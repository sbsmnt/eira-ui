import { findComponentPage } from "~/app/_components/component-pages";
import registry from "../../../../registry.json";

/**
 * What a component brings into an app, read from the registry: the third-party packages
 * `shadcn add` installs for it, and the other Eira components it's built on.
 */

type Item = {
  name: string;
  title?: string;
  dependencies?: string[];
  registryDependencies?: string[];
};

const items = new Map((registry.items as Item[]).map((item) => [item.name, item]));

/** Registry items every component shares, which aren't worth listing on each page. */
const foundations = new Set(["utils", "theme", "motion"]);

function eiraName(dependency: string) {
  return dependency.startsWith("@eira/") ? dependency.slice("@eira/".length) : dependency;
}

type Library = {
  name: string;
  /** What it does for Eira. */
  purpose: string;
  url: string;
  /** The Eira component it comes with, when the component doesn't use it directly. */
  via?: { name: string; title: string };
};

/** Known packages, with what they're for; anything else links to npm. */
function describe(name: string): Pick<Library, "purpose" | "url"> {
  if (name === "motion") return { purpose: "Animation", url: "https://motion.dev" };
  if (name === "class-variance-authority")
    return { purpose: "Variant class names", url: "https://cva.style" };
  if (name === "recharts") return { purpose: "Chart rendering", url: "https://recharts.org" };
  if (name === "shiki") return { purpose: "Syntax highlighting", url: "https://shiki.style" };
  if (name === "@tanstack/react-virtual")
    return { purpose: "Drawing only the rows in view", url: "https://tanstack.com/virtual" };
  if (name === "libphonenumber-js")
    return {
      purpose: "Phone number formats and rules",
      url: "https://gitlab.com/catamphetamine/libphonenumber-js",
    };
  if (name === "react-resizable-panels")
    return {
      purpose: "Resizable panel layout",
      url: "https://github.com/bvaughn/react-resizable-panels",
    };
  if (name.startsWith("@radix-ui/react-")) {
    const part = name.slice("@radix-ui/react-".length).replace(/-/g, " ");
    return {
      purpose: `Accessible ${part} behaviour (Radix UI)`,
      url: "https://www.radix-ui.com/primitives",
    };
  }
  return { purpose: "", url: `https://www.npmjs.com/package/${name}` };
}

/** The docs page's title where there is one, so names read the same as in the sidebar. */
function titleOf(name: string) {
  return findComponentPage(name)?.title ?? items.get(name)?.title ?? name;
}

/**
 * The packages a component needs: its own first, then those its Eira dependencies bring,
 * each with the first component that brings it.
 */
export function getLibraries(name: string): Library[] {
  const item = items.get(name);
  if (!item) return [];
  const found = new Map<string, Library>();
  for (const dependency of item.dependencies ?? []) {
    found.set(dependency, { name: dependency, ...describe(dependency) });
  }
  // Walk the Eira components it's built on, breadth first, so the nearest one is named.
  const queue = (item.registryDependencies ?? []).map(eiraName);
  const seen = new Set<string>([name]);
  while (queue.length > 0) {
    const next = queue.shift();
    if (!next || seen.has(next)) continue;
    seen.add(next);
    const dependency = items.get(next);
    if (!dependency) continue;
    for (const library of dependency.dependencies ?? []) {
      if (found.has(library)) continue;
      found.set(library, {
        name: library,
        ...describe(library),
        via: { name: next, title: titleOf(next) },
      });
    }
    queue.push(...(dependency.registryDependencies ?? []).map(eiraName));
  }
  return [...found.values()];
}

/** The Eira components a component is built on, leaving out the shared foundations. */
export function getBuiltOn(name: string) {
  const item = items.get(name);
  return (item?.registryDependencies ?? [])
    .map(eiraName)
    .filter((dependency) => !foundations.has(dependency) && items.has(dependency))
    .map((dependency) => ({ name: dependency, title: titleOf(dependency) }));
}
