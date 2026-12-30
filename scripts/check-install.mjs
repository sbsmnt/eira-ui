#!/usr/bin/env node
/**
 * Installs all of Eira into new apps with the shadcn CLI, the way people do, and checks that it
 * works there.
 *
 *   pnpm registry:build && pnpm test:install           # both kinds of project
 *   pnpm test:install radix                            # one of them
 *   pnpm test:install https://eira-ui.com/r            # what's online, not this folder's build
 *
 * The CLI rewrites what it installs to suit the project, and still says it went well when the result
 * is broken. So this checks that every component arrives with the code it was published with, has no
 * type errors, and builds. It uses the newest CLI on purpose, as that's what people get.
 */
import { execFile } from "node:child_process";
import { createReadStream, existsSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const root = fileURLToPath(new URL("..", import.meta.url));
const published = path.join(root, "apps/docs/public/r");
const ts = createRequire(path.join(root, "packages/ui/package.json"))("typescript");
const run = promisify(execFile);

/** What each kind of project is set up with. "default" is whatever a new one gets. */
const projects = { default: [], radix: ["--base", "radix"] };
const wanted = process.argv.slice(2).filter((word) => !word.startsWith("http"));
const online = process.argv.slice(2).find((word) => word.startsWith("http"));
for (const name of wanted) {
  if (!projects[name]) {
    console.error(
      `There's no "${name}" project. Choose from: ${Object.keys(projects).join(", ")}.`,
    );
    process.exit(1);
  }
}

if (!online && !existsSync(path.join(published, "registry.json"))) {
  console.error("Nothing to install yet. Run pnpm registry:build first.");
  process.exit(1);
}
const server = createServer((request, response) => {
  const name = path.basename(new URL(request.url, "http://localhost").pathname);
  const file = path.join(published, name);
  if (!existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, { "Content-Type": "application/json" });
  createReadStream(file).pipe(response);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const registryUrl = online?.replace(/\/+$/, "") ?? `http://127.0.0.1:${server.address().port}`;

const load = async (name) => {
  const response = await fetch(`${registryUrl}/${name}.json`);
  if (!response.ok) throw new Error(`${registryUrl}/${name}.json answered ${response.status}`);
  return response.json();
};
const { items } = await load("registry");
const ui = items.filter(({ type }) => type === "registry:ui").map(({ name }) => name);
// The icons are all made by the same script, so one of them speaks for the rest.
const components = ui.filter((name) => !name.startsWith("icon-"));
const names = [...components, "icon-bell"];

const printer = ts.createPrinter({ removeComments: true });
/**
 * The code alone, without comments, layout or "use client", which the CLI may change without harm.
 */
function codeOf(source) {
  const file = ts.createSourceFile(
    "file.tsx",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const statements = file.statements.filter(
    (one) => !(ts.isExpressionStatement(one) && ts.isStringLiteral(one.expression)),
  );
  return statements
    .map((one) => printer.printNode(ts.EmitHint.Unspecified, one, file))
    .join("\n")
    .replace(/\s+/g, "");
}

const files = {
  "package.json": JSON.stringify({
    name: "eira-install-check",
    private: true,
    type: "module",
    dependencies: { react: "^19.0.0", "react-dom": "^19.0.0" },
    devDependencies: {
      "@tailwindcss/vite": "^4.0.0",
      "@types/node": "^24.0.0",
      "@types/react": "^19.0.0",
      "@types/react-dom": "^19.0.0",
      "@vitejs/plugin-react": "^6.0.0",
      tailwindcss: "^4.0.0",
      typescript: "^5.9.0",
      vite: "^8.0.0",
    },
  }),
  "tsconfig.json": JSON.stringify({
    compilerOptions: {
      target: "es2023",
      lib: ["ES2023", "DOM", "DOM.Iterable"],
      module: "esnext",
      moduleResolution: "bundler",
      types: ["vite/client"],
      jsx: "react-jsx",
      strict: true,
      skipLibCheck: true,
      noEmit: true,
      paths: { "@/*": ["./src/*"] },
    },
    include: ["src"],
  }),
  "vite.config.ts": `import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
});
`,
  "index.html": `<div id="root"></div><script type="module" src="/src/main.tsx"></script>`,
  "src/index.css": `@import "tailwindcss";\n`,
};

async function check(project) {
  const app = await mkdtemp(path.join(tmpdir(), `eira-install-${project}-`));
  const problems = [];
  const npx = (...args) =>
    run("npx", ["--yes", ...args], { cwd: app, maxBuffer: 64 * 1024 * 1024, timeout: 300_000 });
  try {
    await mkdir(path.join(app, "src"));
    for (const [name, text] of Object.entries(files)) await writeFile(path.join(app, name), text);
    await run("npm", ["install", "--no-audit", "--no-fund"], { cwd: app, timeout: 300_000 });
    await npx("shadcn@latest", "init", "--defaults", "--yes", ...projects[project]);

    const configPath = path.join(app, "components.json");
    const config = JSON.parse(readFileSync(configPath, "utf8"));
    config.registries = { ...config.registries, "@eira": `${registryUrl}/{name}.json` };
    await writeFile(configPath, JSON.stringify(config));
    const all = ["theme", ...names].map((name) => `@eira/${name}`);
    await npx("shadcn@latest", "add", ...all, "--yes", "--overwrite");

    // Everything is imported, so that the build can't leave any of it out.
    const imports = [];
    for (const name of names) {
      const file = (await load(name)).files.find((one) =>
        one.path.endsWith(`/${name.replace(/^icon-/, "")}.tsx`),
      );
      const place = name.startsWith("icon-") ? `icons/${name.slice(5)}` : name;
      const installed = path.join(app, `src/components/ui/${place}.tsx`);
      if (!file || !existsSync(installed)) {
        problems.push(`${name} wasn't installed`);
        continue;
      }
      if (codeOf(file.content) !== codeOf(readFileSync(installed, "utf8"))) {
        problems.push(`${name} was rewritten by the CLI`);
      }
      imports.push(`import * as part${imports.length} from "@/components/ui/${place}";`);
    }
    await writeFile(
      path.join(app, "src/main.tsx"),
      `import "./index.css";\n${imports.join("\n")}\nconsole.log(${imports.map((_, i) => `part${i}`).join(", ")});\n`,
    );
    const steps = [
      ["Type errors", "tsc"],
      ["The build failed", "vite", "build"],
    ];
    await Promise.all(
      steps.map(([title, ...command]) =>
        npx(...command).catch((error) => {
          const lines = `${error.stdout}${error.stderr}`.trim().split("\n");
          const shown = lines.filter((line) => !line.startsWith(" ")).slice(0, 12);
          problems.push(`${title}:\n    ${shown.join("\n    ")}`);
        }),
      ),
    );
    return { project, style: config.style, problems };
  } catch (error) {
    // The CLI writes what went wrong to either.
    const said = `${error.stdout ?? ""}${error.stderr ?? ""}`.trim().split("\n").slice(-12);
    return { project, problems: [`${error.message.split("\n")[0]}\n    ${said.join("\n    ")}`] };
  } finally {
    await rm(app, { recursive: true, force: true });
  }
}

const results = await Promise.all((wanted.length ? wanted : Object.keys(projects)).map(check));
server.close();
for (const { project, style, problems } of results) {
  const where = `${project} project${style ? ` (${style})` : ""}`;
  if (problems.length) {
    console.error(`✗ ${where}: ${problems.length} problems\n  ${problems.join("\n  ")}`);
    process.exitCode = 1;
  } else
    process.stdout.write(
      `✓ ${where}: all ${components.length} components install, type-check and build\n`,
    );
}
