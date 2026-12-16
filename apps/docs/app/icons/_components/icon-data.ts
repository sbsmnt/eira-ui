import { type IconIndexEntry, iconIndex } from "./icon-index";

export type IconEntry = IconIndexEntry;

/** Every animated icon, most popular first. */
export const iconEntries = iconIndex;

const categoryLabels: Record<string, string> = {
  ai: "AI",
  "food-beverage": "Food & beverage",
  "letters-digits": "Letters & digits",
};

/** A category's display name, e.g. "food-beverage" → "Food & beverage". */
export function categoryLabel(category: string) {
  return (
    categoryLabels[category] ??
    `${category.charAt(0).toUpperCase()}${category.slice(1).replaceAll("-", " ")}`
  );
}

/** Lucide's categories that have icons here, with how many, by name. */
export const iconCategories = Object.entries(
  iconEntries.reduce<Record<string, number>>((counts, entry) => {
    for (const category of entry.categories) counts[category] = (counts[category] ?? 0) + 1;
    return counts;
  }, {}),
)
  .map(([name, count]) => ({ name, count }))
  .sort((a, b) => categoryLabel(a.name).localeCompare(categoryLabel(b.name)));

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

export type IconMatch = {
  entry: IconEntry;
  /** An animation whose name matched the query, to play on hover. */
  animation?: string;
};

type Searchable = {
  entry: IconEntry;
  name: string;
  tags: string[];
  categories: string[];
  animations: [string, string][];
};

const searchable: Searchable[] = iconEntries.map((entry) => ({
  entry,
  name: normalize(entry.name.replaceAll("-", " ")),
  tags: entry.tags.map(normalize),
  categories: entry.categories.map((category) => normalize(categoryLabel(category))),
  animations: Object.entries(entry.animations).map(([name, text]) => [name, normalize(text)]),
}));

/**
 * Icons matching a query, best first: name matches, then tags and categories, then animations
 * (by name or description). Every word of the query has to match somewhere. Ties keep Lucide's
 * popularity order.
 */
export function searchIcons(query: string, category?: string): IconMatch[] {
  // Hyphens count as spaces, so "rotate-cw" finds rotate-cw.
  const phrase = normalize(query).replaceAll("-", " ").replace(/\s+/g, " ");
  const words = phrase.split(" ").filter(Boolean);
  const pool = category
    ? searchable.filter((item) => item.entry.categories.includes(category))
    : searchable;
  if (words.length === 0) return pool.map(({ entry }) => ({ entry }));

  const results: { match: IconMatch; score: number; rank: number }[] = [];
  pool.forEach((item, rank) => {
    // The whole query naming the icon beats any partial match.
    let score = item.name === phrase ? 10 : 0;
    let animation: string | undefined;
    const allMatch = words.every((word) => {
      if (item.name === word) {
        score += 6;
        return true;
      }
      if (item.name.includes(word)) {
        score += item.name.startsWith(word) ? 4 : 3;
        return true;
      }
      if (item.tags.some((tag) => tag.startsWith(word))) {
        score += 2;
        return true;
      }
      if (
        item.tags.some((tag) => tag.includes(word)) ||
        item.categories.some((category) => category.startsWith(word))
      ) {
        score += 1.5;
        return true;
      }
      const byName = item.animations.find(
        ([name]) => name !== "default" && name !== "draw" && name.startsWith(word),
      );
      if (byName) {
        animation ??= byName[0];
        score += 2;
        return true;
      }
      const byDescription = item.animations.find(([, text]) => text.includes(word));
      if (byDescription) {
        animation ??= byDescription[0];
        score += 1;
        return true;
      }
      return false;
    });
    if (allMatch) results.push({ match: { entry: item.entry, animation }, score, rank });
  });
  return results.sort((a, b) => b.score - a.score || a.rank - b.rank).map((result) => result.match);
}
