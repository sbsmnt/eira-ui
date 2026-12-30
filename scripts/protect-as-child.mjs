#!/usr/bin/env node
/**
 * Keeps the shadcn CLI from breaking Eira's components as it installs them. Runs after `shadcn
 * build`, on what it wrote to apps/docs/public/r.
 *
 * In a project set up with Base UI, which is what new ones get, the CLI turns `<Trigger asChild>`
 * into Base UI's `<Trigger render={…}>`. Eira is made with Radix whatever the project uses, and Radix
 * doesn't know `render`. There's no way to ask the CLI not to, but it only looks for the attribute, so
 * the published files pass the same prop as `{...{ asChild: true }}`. The source stays as it is.
 *
 * `pnpm test:install` checks that it works.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const published = path.join(root, "apps/docs/public/r");
const ts = createRequire(path.join(root, "packages/ui/package.json"))("typescript");

function protect(source) {
  const file = ts.createSourceFile(
    "file.tsx",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const edits = [];
  const visit = (node) => {
    // An element without children is left alone by the CLI too.
    if (
      ts.isJsxAttribute(node) &&
      node.name.getText() === "asChild" &&
      ts.isJsxOpeningElement(node.parent.parent)
    ) {
      const value = node.initializer?.expression?.getText() ?? "true";
      const prop = value === "asChild" ? "asChild" : `asChild: ${value}`;
      edits.push({ start: node.getStart(), end: node.end, text: `{...{ ${prop} }}` });
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  // From the end, so that the places before stay where they are.
  return edits
    .reverse()
    .reduce(
      (text, { start, end, text: put }) => text.slice(0, start) + put + text.slice(end),
      source,
    );
}

let count = 0;
for (const name of readdirSync(published)) {
  if (!name.endsWith(".json")) continue;
  const place = path.join(published, name);
  const item = JSON.parse(readFileSync(place, "utf8"));
  let changed = false;
  for (const file of item.files ?? []) {
    if (!file.content?.includes("asChild") || !file.path.endsWith(".tsx")) continue;
    const content = protect(file.content);
    if (content === file.content) continue;
    file.content = content;
    changed = true;
  }
  if (!changed) continue;
  writeFileSync(place, JSON.stringify(item, null, 2));
  count++;
}
process.stdout.write(`Kept asChild safe in ${count} components.\n`);
