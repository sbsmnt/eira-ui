#!/usr/bin/env node
/**
 * Generates the `theme` registry item in registry.json from packages/ui/src/styles/eira.css,
 * so the token file stays the single source of truth.
 *
 *   node scripts/build-theme.mjs          # rewrite registry.json
 *   node scripts/build-theme.mjs --check  # exit 1 if registry.json is stale
 *
 * Mapping (see https://ui.shadcn.com/docs/registry/registry-item-json):
 *   :root { --x }          → cssVars.light.x
 *   .dark { --x }          → cssVars.dark.x
 *   @theme inline { --x }  → cssVars.theme.x
 *   anything else          → css (at-rules and selectors, nested as objects)
 *   @custom-variant        → skipped: `shadcn init` already defines the dark variant
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import postcss from "postcss";

const root = fileURLToPath(new URL("..", import.meta.url));
const cssPath = `${root}packages/ui/src/styles/eira.css`;
const registryPath = `${root}registry.json`;

/** Collapse multi-line values such as linear() to one line. */
const clean = (value) => value.replace(/\s+/g, " ").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");

function declarations(node, { stripDashes }) {
  const out = {};
  node.each((child) => {
    if (child.type !== "decl") return;
    out[stripDashes ? child.prop.replace(/^--/, "") : child.prop] = clean(child.value);
  });
  return out;
}

/** Adds a block under key, merging it into an earlier block with the same selector or at-rule. */
function addBlock(target, key, block) {
  const existing = target[key];
  if (existing && typeof existing === "object") {
    for (const [childKey, value] of Object.entries(block)) {
      if (typeof value === "object") addBlock(existing, childKey, value);
      else existing[childKey] = value;
    }
  } else {
    target[key] = block;
  }
}

const atRuleKey = (node) => clean(`@${node.name} ${node.params}`.trim());

/** Turns a rule or at-rule body into the nested-object shape of the `css` field. */
function toCssObject(node) {
  const out = {};
  node.each((child) => {
    if (child.type === "decl") out[child.prop] = clean(child.value);
    else if (child.type === "rule") addBlock(out, clean(child.selector), toCssObject(child));
    else if (child.type === "atrule") addBlock(out, atRuleKey(child), toCssObject(child));
  });
  return out;
}

export function buildThemeItem(source) {
  const ast = postcss.parse(source);
  const cssVars = { theme: {}, light: {}, dark: {} };
  const css = {};

  ast.each((node) => {
    if (node.type === "rule" && node.selector === ":root") {
      Object.assign(cssVars.light, declarations(node, { stripDashes: true }));
    } else if (node.type === "rule" && node.selector === ".dark") {
      Object.assign(cssVars.dark, declarations(node, { stripDashes: true }));
    } else if (node.type === "atrule" && node.name === "theme" && node.params === "inline") {
      Object.assign(cssVars.theme, declarations(node, { stripDashes: true }));
    } else if (node.type === "atrule" && node.name === "custom-variant") {
      // Provided by the consumer's shadcn setup.
    } else if (node.type === "atrule") {
      addBlock(css, atRuleKey(node), toCssObject(node));
    } else if (node.type === "rule") {
      addBlock(css, clean(node.selector), toCssObject(node));
    }
  });

  return {
    name: "theme",
    type: "registry:theme",
    title: "Eira theme",
    description:
      "Eira's colour, radius and motion tokens (OKLCH light/dark palettes, durations and spring easings). Generated from eira.css.",
    cssVars,
    css,
  };
}

function main() {
  const check = process.argv.includes("--check");
  const registry = JSON.parse(readFileSync(registryPath, "utf8"));
  const item = buildThemeItem(readFileSync(cssPath, "utf8"));

  const index = registry.items.findIndex((entry) => entry.name === item.name);
  const items = [...registry.items];
  if (index === -1) items.unshift(item);
  else items[index] = item;

  // Compare data, not text: Biome reformats registry.json after we write it.
  const next = JSON.stringify({ ...registry, items }, null, 2);
  const current = JSON.stringify(registry, null, 2);

  if (check) {
    if (next !== current) {
      console.error("registry.json is out of date with eira.css. Run `pnpm registry:build`.");
      process.exit(1);
    }
    return;
  }
  if (next !== current) writeFileSync(registryPath, `${next}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
