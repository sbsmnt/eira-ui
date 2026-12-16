/**
 * Reads Lucide's icon shapes from the installed lucide-react, so generated icons always match
 * the Lucide version the docs use.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const require = createRequire(join(root, "apps/docs/package.json"));
const lucideDir = dirname(require.resolve("lucide-react/package.json"));
const iconsDir = join(lucideDir, "dist/esm/icons");

export const lucideVersion = JSON.parse(
  readFileSync(join(lucideDir, "package.json"), "utf8"),
).version;

/** Every Lucide icon name. */
export function allIconNames() {
  return readdirSync(iconsDir)
    .filter((file) => file.endsWith(".mjs"))
    .map((file) => file.slice(0, -4));
}

const cache = new Map();

/** An icon's nodes: [tag, attributes][] (Lucide's `key` attributes dropped). */
export function iconNodes(name) {
  if (cache.has(name)) return cache.get(name);
  const file = join(iconsDir, `${name}.mjs`);
  if (!existsSync(file)) return null;
  const source = readFileSync(file, "utf8");
  // Aliases re-export another icon.
  const alias = source.match(/export \{ default \} from '\.\/([\w-]+)\.mjs'/);
  if (alias) return iconNodes(alias[1]);
  const match = source.match(/const __iconData = (\{[\s\S]*?\n\});/);
  if (!match) throw new Error(`Could not read Lucide's ${name}`);
  const data = Function(`"use strict"; return (${match[1]});`)();
  const nodes = data.node.map(([tag, attrs]) => {
    const { key: _key, ...rest } = attrs;
    return [tag, rest];
  });
  cache.set(name, nodes);
  return nodes;
}
