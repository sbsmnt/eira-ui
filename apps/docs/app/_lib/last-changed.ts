import { execFileSync } from "node:child_process";
import path from "node:path";

const root = path.join(process.cwd(), "..", "..");

/** When each file was last committed. Empty where the history isn't all there, as in CI. */
let known: Map<string, string> | undefined;
function history() {
  if (known) return known;
  known = new Map();
  const git = (...args: string[]) =>
    execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
    });
  try {
    if (git("rev-parse", "--is-shallow-repository").trim() === "true") return known;
    let date = "";
    // Newest first, so the first time a file comes up is its last change.
    for (const line of git("log", "--format=date:%cI", "--name-only").split("\n")) {
      if (line.startsWith("date:")) date = line.slice(5);
      else if (line && !known.has(line)) known.set(line, date);
    }
  } catch {
    known.clear();
  }
  return known;
}

/** The last commit to any of these files or folders, given from the top of the repository. */
export function lastChanged(...paths: string[]) {
  let last: string | undefined;
  for (const [file, date] of history()) {
    if (!paths.some((one) => file === one || file.startsWith(`${one}/`))) continue;
    if (!last || new Date(date) > new Date(last)) last = date;
  }
  return last;
}

export const componentChanged = (slug: string, showcase: string) =>
  lastChanged(`packages/ui/src/components/ui/${slug}.tsx`, `apps/docs/app/_components/${showcase}`);
