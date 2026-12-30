import { components } from "~/app/_components/docs-nav";
import { examples } from "~/app/examples/_components/examples";

export type Page = { path: string; label: string };

/** What other libraries call some of the components. */
const otherNames: Record<string, string[]> = {
  dialog: ["modal"],
  toast: ["sonner", "snackbar"],
  combobox: ["autocomplete"],
  stepper: ["wizard"],
};

/** Every page, with other names people may try for it. */
const pages: (Page & { names: string[] })[] = [
  ...components.map(({ id, label }) => ({
    path: `/components/${id}`,
    label,
    names: [id, ...(otherNames[id] ?? [])],
  })),
  ...examples.map(({ slug, title }) => ({
    path: `/examples/${slug}`,
    label: `${title} example`,
    names: [slug],
  })),
  { path: "/", label: "Components", names: ["components", "docs", "home", "introduction"] },
  { path: "/#install", label: "Install", names: ["install", "installation", "setup"] },
  { path: "/animated-icons", label: "Animated icons", names: ["animated-icons", "icons"] },
  { path: "/examples", label: "Examples", names: ["examples", "blocks", "templates"] },
  { path: "/themes", label: "Theme playground", names: ["themes", "theming", "playground"] },
  { path: "/ai", label: "Use with AI", names: ["ai", "agents", "skill", "mcp"] },
  { path: "/faq", label: "Common questions", names: ["faq", "questions", "help"] },
];

/** Just the letters and numbers, so that "Date_Picker" and "date-picker" are the same. */
const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/** How many letters have to be added, removed, changed or swapped to get from one to the other. */
function typos(a: string, b: string) {
  const counts = new Map<string, number>();
  // What's left to compare from each place onwards, worked out once.
  const from = (i: number, j: number): number => {
    if (i === a.length || j === b.length) return a.length - i + b.length - j;
    const place = `${i},${j}`;
    const known = counts.get(place);
    if (known !== undefined) return known;
    let count = Math.min(
      from(i + 1, j) + 1,
      from(i, j + 1) + 1,
      from(i + 1, j + 1) + (a[i] === b[j] ? 0 : 1),
    );
    if (i + 1 < a.length && a[i] === b[j + 1] && a[i + 1] === b[j]) {
      count = Math.min(count, from(i + 2, j + 2) + 1);
    }
    counts.set(place, count);
    return count;
  };
  return from(0, 0);
}

/** How far a name is from what was asked for: 0 is the same, and Infinity nothing like it. */
function distance(asked: string, name: string) {
  if (asked === name) return 0;
  if (`${asked}s` === name || asked === `${name}s`) return 0.5;
  // "picker" in "date-picker", or "button" in "button-primary". Shorter ones match by accident.
  if (Math.min(asked.length, name.length) >= 4 && (name.includes(asked) || asked.includes(name))) {
    return 1.5 + Math.abs(name.length - asked.length) / 100;
  }
  const allowed = Math.min(3, Math.floor(Math.max(asked.length, name.length) / 3));
  // Too different in length to be a typo, which also keeps long addresses quick.
  if (Math.abs(asked.length - name.length) > allowed) return Number.POSITIVE_INFINITY;
  const count = typos(asked, name);
  return count <= allowed ? count : Number.POSITIVE_INFINITY;
}

/** The pages an address that doesn't exist may have been meant for, the likeliest first. */
export function closestPages(address: string, most = 3): Page[] {
  const asked = plain(
    address
      .split("/")
      .filter(Boolean)
      .at(-1)
      ?.replace(/\.(html?|mdx?|tsx?|json|txt)$/i, "") ?? "",
  );
  if (!asked) return [];
  const found = pages
    .map(({ path, label, names }) => ({
      path,
      label,
      far: Math.min(...names.map((name) => distance(asked, plain(name)))),
    }))
    .filter(({ far }) => far < Number.POSITIVE_INFINITY)
    .sort((a, b) => a.far - b.far);
  // With the page itself found, near misses are only noise.
  const sure = found.filter(({ far }) => far < 1);
  return (sure.length ? sure : found).slice(0, most).map(({ path, label }) => ({ path, label }));
}
