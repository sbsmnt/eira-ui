import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import * as lucide from "lucide-react";
import ts from "typescript";

/**
 * Reads the docs' own source at build time, so the code shown for a demo is always the code
 * that runs it.
 *
 * - getDemoCode: for each <Demo> in a showcase file, the demo's JSX plus every top-level
 *   function, constant and type it uses, and the imports those need, as one example file.
 * - getUsage: the usage examples from a component's header comment, with its import.
 * - getImport: the import for every part of a component, checked against its exports.
 */

const root = path.join(process.cwd(), "..", "..");
const showcaseDir = path.join(process.cwd(), "app", "_components");
const componentDir = path.join(root, "packages", "ui", "src", "components", "ui");

/** Docs-only import paths, rewritten to where `shadcn add` puts things in an app. */
function appPath(specifier: string) {
  return specifier
    .replace(/^@eira\/ui\/components\//, "@/components/ui/")
    .replace(/^@eira\/ui\/lib\//, "@/lib/");
}

/** Strips the common indent from every line but the first, then indents them all by `by`. */
function reindent(text: string, by: string) {
  const lines = text.split("\n");
  const rest = lines.slice(1).filter((line) => line.trim());
  const common = Math.min(...rest.map((line) => line.match(/^ */)?.[0].length ?? 0), Infinity);
  return lines
    .map((line, index) => {
      if (!line.trim()) return "";
      return by + (index === 0 ? line : line.slice(Number.isFinite(common) ? common : 0));
    })
    .join("\n");
}

/** A name that only labels something, like a property key, rather than using a variable. */
function isLabel(identifier: ts.Identifier) {
  const parent = identifier.parent;
  return (
    (ts.isPropertyAccessExpression(parent) && parent.name === identifier) ||
    (ts.isPropertyAssignment(parent) && parent.name === identifier) ||
    (ts.isPropertySignature(parent) && parent.name === identifier) ||
    (ts.isMethodDeclaration(parent) && parent.name === identifier) ||
    (ts.isBindingElement(parent) && parent.propertyName === identifier) ||
    (ts.isQualifiedName(parent) && parent.right === identifier) ||
    ts.isJsxAttribute(parent)
  );
}

/** Every variable, function or type name used inside a node. */
function identifiers(node: ts.Node, into = new Set<string>()) {
  const visit = (child: ts.Node) => {
    if (ts.isIdentifier(child) && !isLabel(child)) into.add(child.text);
    ts.forEachChild(child, visit);
  };
  visit(node);
  return into;
}

/** The names a binding introduces, including each part of a destructuring. */
function bindingNames(name: ts.BindingName): string[] {
  if (ts.isIdentifier(name)) return [name.text];
  return name.elements.flatMap((element) =>
    ts.isOmittedExpression(element) ? [] : bindingNames(element.name),
  );
}

function declaredNames(statement: ts.Statement): string[] {
  if (
    (ts.isFunctionDeclaration(statement) ||
      ts.isTypeAliasDeclaration(statement) ||
      ts.isInterfaceDeclaration(statement) ||
      ts.isClassDeclaration(statement) ||
      ts.isEnumDeclaration(statement)) &&
    statement.name
  )
    return [statement.name.text];
  if (ts.isVariableStatement(statement))
    return statement.declarationList.declarations.flatMap((declaration) =>
      bindingNames(declaration.name),
    );
  return [];
}

function attribute(element: ts.JsxOpeningLikeElement, name: string) {
  for (const property of element.attributes.properties) {
    if (!ts.isJsxAttribute(property) || property.name.getText() !== name) continue;
    const value = property.initializer;
    if (!value) return "";
    if (ts.isStringLiteral(value)) return value.text;
    if (ts.isJsxExpression(value) && value.expression) {
      const expression = value.expression;
      if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression))
        return expression.text;
    }
  }
  return null;
}

type DemoCode = { title: string; code: string };

// Keyed by the file's modification time too, so the dev server picks up edits.
const cache = new Map<string, { modified: number; demos: DemoCode[] }>();

/** The code for each demo in a showcase file, by the demo's title. */
export function getDemoCode(file: string): DemoCode[] {
  const filePath = path.join(showcaseDir, file);
  const modified = statSync(filePath).mtimeMs;
  const cached = cache.get(file);
  if (cached?.modified === modified) return cached.demos;
  const text = readFileSync(filePath, "utf8");
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  const imports = source.statements.filter(ts.isImportDeclaration);
  const declarations = source.statements.filter((statement) => declaredNames(statement).length);
  const byName = new Map<string, ts.Statement>();
  for (const statement of declarations)
    for (const name of declaredNames(statement)) byName.set(name, statement);

  const demos: DemoCode[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText() === "Demo") {
      const title = attribute(node.openingElement, "title");
      const children = node.children.filter(
        (child) => !(ts.isJsxText(child) && !child.text.trim()),
      );
      if (title !== null && children.length)
        demos.push({ title, code: build(children, enclosingStatements(node)) });
      return;
    }
    ts.forEachChild(node, visit);
  };

  /** Statements in the functions around a demo, such as the state its JSX reads. */
  const enclosingStatements = (node: ts.Node) => {
    const found: ts.Statement[] = [];
    for (let parent = node.parent; parent && parent !== source; parent = parent.parent) {
      if (
        (ts.isFunctionDeclaration(parent) ||
          ts.isArrowFunction(parent) ||
          ts.isFunctionExpression(parent)) &&
        parent.body &&
        ts.isBlock(parent.body)
      )
        found.unshift(
          ...parent.body.statements.filter((statement) => declaredNames(statement).length),
        );
    }
    return found;
  };

  const build = (children: ts.JsxChild[], enclosing: ts.Statement[]) => {
    // Everything the demo uses, following top-level helpers to what they use in turn.
    const used = new Set<string>();
    for (const child of children) identifiers(child, used);
    const included = new Set<ts.Statement>();
    const localByName = new Map<string, ts.Statement>();
    for (const statement of enclosing)
      for (const name of declaredNames(statement)) localByName.set(name, statement);
    const locals = new Set<ts.Statement>();
    const queue = [...used];
    while (queue.length) {
      const name = queue.pop() as string;
      const local = localByName.get(name);
      if (local && !locals.has(local)) {
        locals.add(local);
        for (const inner of identifiers(local)) {
          used.add(inner);
          queue.push(inner);
        }
        continue;
      }
      const statement = byName.get(name);
      if (!statement || included.has(statement)) continue;
      included.add(statement);
      for (const inner of identifiers(statement)) {
        used.add(inner);
        queue.push(inner);
      }
    }

    const importLines: string[] = [];
    for (const declaration of imports) {
      const from = (declaration.moduleSpecifier as ts.StringLiteral).text;
      if (from === "~/app/_components/demo") continue;
      const clause = declaration.importClause;
      if (!clause) continue;
      const parts: string[] = [];
      if (clause.name && used.has(clause.name.text)) parts.push(clause.name.text);
      const bindings = clause.namedBindings;
      if (bindings && ts.isNamespaceImport(bindings) && used.has(bindings.name.text))
        parts.push(`* as ${bindings.name.text}`);
      if (bindings && ts.isNamedImports(bindings)) {
        const named = bindings.elements
          .filter((element) => used.has(element.name.text))
          .map((element) => element.getText());
        if (named.length) parts.push(named.join(", "));
      }
      if (parts.length) {
        const typeOnly = clause.isTypeOnly ? "type " : "";
        const named = bindings && ts.isNamedImports(bindings) ? parts.pop() : undefined;
        const head = parts.join(", ");
        const end = ` from "${appPath(from)}";`;
        let line = `import ${typeOnly}${[head, named && `{ ${named} }`].filter(Boolean).join(", ")}${end}`;
        // Like the formatter: long named imports go one to a line.
        if (named && line.length > 100)
          line = `import ${typeOnly}${head ? `${head}, ` : ""}{\n${named
            .split(", ")
            .map((name) => `  ${name},`)
            .join("\n")}\n}${end}`;
        importLines.push(line);
      }
    }

    const helpers = declarations
      .filter((statement) => included.has(statement))
      .map((statement) => statement.getText().replace(/^export /, ""));

    // A demo that is just one local component shows that component, exported; anything
    // else is wrapped in an Example component.
    const only = children.length === 1 ? children[0] : undefined;
    const lone =
      locals.size === 0 &&
      only &&
      ts.isJsxSelfClosingElement(only) &&
      only.attributes.properties.length === 0 &&
      byName.has(only.tagName.getText()) &&
      ts.isFunctionDeclaration(byName.get(only.tagName.getText()) as ts.Statement);
    let body: string;
    if (lone) {
      const name = (only as ts.JsxSelfClosingElement).tagName.getText();
      body = helpers
        .map((helper) =>
          helper.replace(new RegExp(`^function ${name}\\b`), `export function ${name}`),
        )
        .join("\n\n");
    } else {
      const first = children[0] as ts.JsxChild;
      const last = children[children.length - 1] as ts.JsxChild;
      const jsx = text.slice(first.getStart(source), last.getEnd());
      const wrapped =
        children.length === 1 &&
        (ts.isJsxElement(first) || ts.isJsxSelfClosingElement(first) || ts.isJsxFragment(first))
          ? reindent(jsx, "    ")
          : `    <>\n${reindent(jsx, "      ")}\n    </>`;
      const setup = enclosing
        .filter((statement) => locals.has(statement))
        .map((statement) => reindent(statement.getText(source), "  "))
        .join("\n");
      body = [
        ...helpers,
        `export function Example() {\n${setup ? `${setup}\n\n` : ""}  return (\n${wrapped}\n  );\n}`,
      ].join("\n\n");
    }
    return [importLines.join("\n"), body].filter(Boolean).join("\n\n");
  };

  visit(source);
  cache.set(file, { modified, demos });
  return demos;
}

/** An import of named exports, one to a line when it's long, as the formatter writes it. */
function importLine(names: string[], from: string) {
  const line = `import { ${names.join(", ")} } from "${from}";`;
  if (line.length <= 100) return line;
  return `import {\n${names.map((name) => `  ${name},`).join("\n")}\n} from "${from}";`;
}

/** The names each component file exports, read once: name → file. */
let exportsIndex: Map<string, string> | null = null;
function exportsByName() {
  if (exportsIndex) return exportsIndex;
  exportsIndex = new Map();
  for (const file of readdirSync(componentDir)) {
    if (!file.endsWith(".tsx") || file.includes(".test.")) continue;
    const text = readFileSync(path.join(componentDir, file), "utf8");
    for (const name of exportedNames(text)) exportsIndex.set(name, file.replace(/\.tsx$/, ""));
  }
  return exportsIndex;
}

function exportedNames(text: string) {
  return [...text.matchAll(/^export \{([^}]*)\};?/gm)]
    .flatMap((match) => (match[1] ?? "").split(","))
    .map((part) => part.trim())
    .filter((part) => part && !part.startsWith("type "));
}

/** The names of everything a component exports, without its types. */
export function getParts(name: string) {
  const text = readFileSync(path.join(componentDir, `${name}.tsx`), "utf8");
  const declared = [...text.matchAll(/^export (?:async )?(?:function|const) (\w+)/gm)];
  return [...exportedNames(text), ...declared.flatMap((match) => match[1] ?? [])];
}

/**
 * The import for all of a component's parts, in the order given. Throws when the names
 * aren't exactly what the component exports, so its docs can't fall behind.
 */
export function getImport(name: string, parts: string[]) {
  const exported = exportedNames(readFileSync(path.join(componentDir, `${name}.tsx`), "utf8"));
  const missing = exported.filter((part) => !parts.includes(part));
  const unknown = parts.filter((part) => !exported.includes(part));
  if (missing.length || unknown.length)
    throw new Error(
      `component-parts.ts is out of step with ${name}.tsx. Undocumented: ${missing.join(", ") || "none"}. Not exported: ${unknown.join(", ") || "none"}.`,
    );
  return importLine(parts, `@/components/ui/${name}`);
}

/**
 * The usage examples from a component's header comment, with imports for the components and
 * Lucide icons they use. The header is the first top-level doc comment that has examples:
 * lines indented two spaces further than its text.
 */
export function getUsage(name: string): string | null {
  let text: string;
  try {
    text = readFileSync(path.join(componentDir, `${name}.tsx`), "utf8");
  } catch {
    return null;
  }
  for (const comment of text.matchAll(/^\/\*\*([\s\S]*?)\*\//gm)) {
    const examples = examplesIn(comment[1] ?? "");
    if (examples) return withImports(examples, name);
  }
  return null;
}

function examplesIn(comment: string) {
  const lines = comment.split("\n").map((line) => line.replace(/^\s*\* ?/, ""));
  const blocks: string[][] = [];
  let current: string[] | null = null;
  for (const line of lines) {
    if (/^ {2}\S/.test(line) || (current && /^ {2,}/.test(line))) {
      current ??= [];
      current.push(line.slice(2));
    } else if (!line.trim() && current) {
      current.push("");
    } else if (current) {
      blocks.push(current);
      current = null;
    }
  }
  if (current) blocks.push(current);
  return blocks
    .map((block) => block.join("\n").trim())
    .filter(Boolean)
    .join("\n\n");
}

function withImports(examples: string, own: string) {
  const index = exportsByName();
  // Real uses only: JSX tags, calls and member access, outside strings.
  const code = examples.replace(/"[^"\n]*"|`[^`]*`|'[^'\n]*'/g, '""');
  const used = new Set(
    [...code.matchAll(/<([A-Za-z][\w]*)|\b([A-Za-z_]\w*)\s*[(.]/g)].map(
      (match) => (match[1] ?? match[2]) as string,
    ),
  );
  const byFile = new Map<string, string[]>();
  const icons: string[] = [];
  for (const word of used) {
    const file = index.get(word);
    if (file) byFile.set(file, [...(byFile.get(file) ?? []), word]);
    else if (/^[A-Z]/.test(word) && word in lucide) icons.push(word);
  }
  // The component's own import first, then the others it's shown with.
  const files = [...byFile.keys()].sort((a, b) => Number(b === own) - Number(a === own));
  const lines = files.map((file) =>
    importLine((byFile.get(file) ?? []).sort(), `@/components/ui/${file}`),
  );
  if (icons.length) lines.push(importLine(icons.sort(), "lucide-react"));
  return `${lines.join("\n")}${lines.length ? "\n\n" : ""}${examples}`;
}
