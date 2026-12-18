"use client";

import * as React from "react";
import type { ThemedToken } from "shiki/bundle/web";
import { CodeBlockCopyButton, useTokens } from "@/components/ui/code-block";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle";
import { cn } from "@/lib/utils";

/**
 * What changed between two versions of a text, in one column or side by side.
 *
 *   <DiffViewer title="cart.ts" lang="ts" oldCode={before} newCode={after} />
 *   <DiffViewer title="cart.ts" oldCode={before} newCode={after} defaultView="split" context={5} />
 *
 * The exact words that changed in a line stand out from the rest of it. Unchanged stretches are
 * folded to a few lines around each change, and open with a click. Give it a `lang` for the same
 * highlighting as a Code Block.
 *
 * Pass both texts in full; it finds the changes itself. An empty `oldCode` shows a new file, and
 * an empty `newCode` a deleted one. Side by side needs room, so in a narrow space it shows one
 * column instead.
 */

type DiffView = "unified" | "split";

type DiffViewerProps = Omit<React.ComponentProps<"div">, "title" | "children"> & {
  oldCode: string;
  newCode: string;
  /** A Shiki language id, such as "tsx" or "json". */
  lang?: string;
  /** A file name for the header, which also names the diff for screen readers. */
  title?: string;
  /** One column or side by side, when you control it. */
  view?: DiffView;
  defaultView?: DiffView;
  onViewChange?: (view: DiffView) => void;
  /** Unchanged lines kept around each change. Default 3. Infinity shows them all. */
  context?: number;
  hideHeader?: boolean;
};

type Range = [start: number, end: number];
type Line = {
  type: "same" | "removed" | "added";
  /** Line numbers from 1, in each version. */
  old: number | null;
  new: number | null;
  text: string;
  /** The parts of the line that changed. */
  changed?: Range[];
};

/** Narrower than this, side by side becomes one column. */
const SPLIT_FROM = 560;
/** Past this many differences, whatever is left counts as replaced, which keeps it quick. */
const MAX_EDITS = 2000;

/**
 * The pairs of positions that match in both lists, by Myers' algorithm: the fewest additions and
 * removals that turn one into the other.
 */
function matchPairs(a: readonly string[], b: readonly string[]): [number, number][] {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const pairs: [number, number][] = [];
  for (let i = 0; i < start; i++) pairs.push([i, i]);
  pairs.push(...matchMiddle(a.slice(start, endA), b.slice(start, endB), start));
  for (let i = 0; endA + i < a.length; i++) pairs.push([endA + i, endB + i]);
  return pairs;
}

function matchMiddle(a: string[], b: string[], shift: number): [number, number][] {
  const n = a.length;
  const m = b.length;
  if (n === 0 || m === 0) return [];
  const limit = Math.min(n + m, MAX_EDITS);
  const zero = limit + 1;
  // The furthest position reached in `a` on each diagonal.
  const reach = new Int32Array(2 * limit + 3);
  const at = (list: Int32Array, index: number) => list[index] as number;
  const history: Int32Array[] = [];
  for (let d = 0; d <= limit; d++) {
    history.push(reach.slice(zero - d - 1, zero + d + 2));
    for (let k = -d; k <= d; k += 2) {
      const down = k === -d || (k !== d && at(reach, zero + k - 1) < at(reach, zero + k + 1));
      let x = down ? at(reach, zero + k + 1) : at(reach, zero + k - 1) + 1;
      while (x < n && x - k < m && a[x] === b[x - k]) x++;
      reach[zero + k] = x;
      if (x >= n && x - k >= m) return retrace(history, n, m, shift);
    }
  }
  return [];
}

/** Walks back from the end through what each step could reach, collecting the matches. */
function retrace(history: Int32Array[], n: number, m: number, shift: number) {
  const pairs: [number, number][] = [];
  let x = n;
  let y = m;
  for (let d = history.length - 1; d >= 0; d--) {
    const reach = history[d] as Int32Array;
    const at = (k: number) => reach[k + d + 1] as number;
    const k = x - y;
    const from = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1;
    const fromX = at(from);
    const fromY = fromX - from;
    while (x > 0 && y > 0 && x > fromX && y > fromY) {
      x--;
      y--;
      pairs.push([x + shift, y + shift]);
    }
    x = fromX;
    y = fromY;
  }
  return pairs.reverse();
}

const words = (text: string) => text.match(/[\p{L}\p{N}_$]+|\s+|[^\p{L}\p{N}_$\s]/gu) ?? [];

/** The changed parts of two versions of a line, or nothing when they've too little in common. */
function changedWords(before: string, after: string): [Range[], Range[]] | null {
  const a = words(before);
  const b = words(after);
  const pairs = matchPairs(a, b);
  const solid = (text: string) => text.replace(/\s/g, "").length;
  const shared = pairs.reduce((sum, [i]) => sum + solid(a[i] as string), 0);
  if (shared * 2 < (solid(before) + solid(after)) * 0.4) return null;
  const ranges = (parts: string[], kept: Set<number>) => {
    const result: Range[] = [];
    let offset = 0;
    parts.forEach((part, index) => {
      const last = result.at(-1);
      if (!kept.has(index)) {
        // Joined to the change before it, over a space if there's one between them.
        if (last && !text(parts, last[1], offset).trim()) last[1] = offset + part.length;
        else result.push([offset, offset + part.length]);
      }
      offset += part.length;
    });
    return result;
  };
  const text = (parts: string[], from: number, to: number) => parts.join("").slice(from, to);
  return [ranges(a, new Set(pairs.map(([i]) => i))), ranges(b, new Set(pairs.map(([, j]) => j)))];
}

const toLines = (text: string) => {
  const lines = text.replace(/\r\n?/g, "\n").replace(/\n$/, "");
  return text === "" ? [] : lines.split("\n");
};

/** Every line of both versions, in order. */
function diffLines(before: string[], after: string[]): Line[] {
  const lines: Line[] = [];
  let i = 0;
  let j = 0;
  const upTo = (endI: number, endJ: number) => {
    const removed: Line[] = [];
    const added: Line[] = [];
    for (; i < endI; i++)
      removed.push({ type: "removed", old: i + 1, new: null, text: before[i] as string });
    for (; j < endJ; j++)
      added.push({ type: "added", old: null, new: j + 1, text: after[j] as string });
    for (let n = 0; n < Math.min(removed.length, added.length); n++) {
      const a = removed[n] as Line;
      const b = added[n] as Line;
      const changed = changedWords(a.text, b.text);
      if (changed) [a.changed, b.changed] = changed;
    }
    lines.push(...removed, ...added);
  };
  for (const [a, b] of matchPairs(before, after)) {
    upTo(a, b);
    lines.push({ type: "same", old: a + 1, new: b + 1, text: after[b] as string });
    i = a + 1;
    j = b + 1;
  }
  upTo(before.length, after.length);
  return lines;
}

type Section = { folded: boolean; lines: Line[]; id: number };

/** Splits the lines into what's shown and the unchanged stretches between that are folded. */
function fold(lines: Line[], context: number): Section[] {
  const near = new Uint8Array(lines.length);
  lines.forEach((line, index) => {
    if (line.type === "same") return;
    const to = Math.min(lines.length - 1, index + context);
    for (let i = Math.max(0, index - context); i <= to; i++) near[i] = 1;
  });
  const sections: Section[] = [];
  for (let i = 0; i < lines.length; ) {
    let end = i;
    while (end < lines.length && near[end] === near[i]) end++;
    // A fold takes a line itself, so it has to save more than one.
    const folded = !near[i] && end - i > 1;
    const last = sections.at(-1);
    if (last && !last.folded && !folded) last.lines.push(...lines.slice(i, end));
    else sections.push({ folded, lines: lines.slice(i, end), id: i });
    i = end;
  }
  return sections;
}

/** Puts removed lines next to the added ones that replace them. */
function sideBySide(lines: Line[]): [Line | null, Line | null][] {
  const rows: [Line | null, Line | null][] = [];
  for (let i = 0; i < lines.length; ) {
    if (lines[i]?.type === "same") {
      rows.push([lines[i] as Line, lines[i] as Line]);
      i++;
      continue;
    }
    const removed: Line[] = [];
    const added: Line[] = [];
    while (lines[i]?.type === "removed") removed.push(lines[i++] as Line);
    while (lines[i]?.type === "added") added.push(lines[i++] as Line);
    for (let n = 0; n < Math.max(removed.length, added.length); n++)
      rows.push([removed[n] ?? null, added[n] ?? null]);
  }
  return rows;
}

const rowColors = {
  same: "",
  removed: "bg-destructive/10",
  added: "bg-emerald-500/12",
};
const markColors = {
  same: "",
  removed: "bg-destructive/25",
  added: "bg-emerald-500/30",
};

/** A line's text, coloured by its language and with the changed words marked. */
function LineText({ line, tokens }: { line: Line; tokens?: ThemedToken[] }) {
  const pieces: React.ReactNode[] = [];
  let offset = 0;
  for (const token of tokens ?? [{ content: line.text, htmlStyle: undefined }]) {
    const end = offset + token.content.length;
    // Cut the token wherever a change starts or stops inside it.
    const cuts = [offset, end];
    for (const range of line.changed ?? [])
      for (const cut of range) if (cut > offset && cut < end) cuts.push(cut);
    cuts.sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i++) {
      const from = cuts[i] as number;
      const to = cuts[i + 1] as number;
      const marked = line.changed?.find(([a, b]) => from >= a && to <= b);
      pieces.push(
        <span
          key={from}
          data-changed={marked ? true : undefined}
          style={token.htmlStyle as React.CSSProperties | undefined}
          className={cn(
            tokens &&
              "text-(--shiki-light) transition-colors duration-(--duration-slow) dark:text-(--shiki-dark)",
            marked && [
              "py-0.5",
              markColors[line.type],
              // Rounded only where the change starts and stops, not at every token in it.
              from === marked[0] && "rounded-l-xs",
              to === marked[1] && "rounded-r-xs",
            ],
          )}
        >
          {token.content.slice(from - offset, to - offset)}
        </span>,
      );
    }
    offset = end;
  }
  return pieces;
}

function NumberCell({ line, side }: { line: Line | null; side: "old" | "new" }) {
  return (
    <td
      data-side={side}
      className={cn(
        "px-2 text-right align-top text-muted-foreground/80 tabular-nums select-none",
        line ? rowColors[line.type] : "bg-muted/40",
      )}
    >
      {line?.[side]}
    </td>
  );
}

function CodeCell({
  line,
  side,
  tokens,
}: {
  line: Line | null;
  side?: "old" | "new";
  tokens?: ThemedToken[];
}) {
  if (!line) return <td data-side={side} className="bg-muted/40" />;
  return (
    <td data-side={side} className={cn("relative py-0 pr-3 pl-6 align-top", rowColors[line.type])}>
      {line.type !== "same" && (
        <>
          <span
            aria-hidden="true"
            className={cn(
              "absolute left-2 select-none",
              line.type === "added" ? "text-emerald-700 dark:text-emerald-400" : "text-destructive",
            )}
          >
            {line.type === "added" ? "+" : "−"}
          </span>
          <span className="sr-only select-none">
            {line.type === "added" ? "Added: " : "Removed: "}
          </span>
        </>
      )}
      <span className="break-words whitespace-pre-wrap">
        {line.text ? <LineText line={line} tokens={tokens} /> : "\u200b"}
      </span>
    </td>
  );
}

function DiffViewer({
  oldCode,
  newCode,
  lang = "text",
  title,
  view: viewProp,
  defaultView = "unified",
  onViewChange,
  context = 3,
  hideHeader = false,
  className,
  ...props
}: DiffViewerProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const table = React.useRef<HTMLTableElement>(null);
  const [uncontrolled, setUncontrolled] = React.useState(defaultView);
  const [narrow, setNarrow] = React.useState(false);
  const wanted = viewProp ?? uncontrolled;
  const split = wanted === "split" && !narrow;

  const before = React.useMemo(() => toLines(oldCode), [oldCode]);
  const after = React.useMemo(() => toLines(newCode), [newCode]);
  const lines = React.useMemo(() => diffLines(before, after), [before, after]);
  const sections = React.useMemo(() => fold(lines, context), [lines, context]);
  const added = lines.filter((line) => line.type === "added").length;
  const removed = lines.filter((line) => line.type === "removed").length;
  const oldTokens = useTokens(before.join("\n"), lang);
  const newTokens = useTokens(after.join("\n"), lang);
  const tokensOf = (line: Line | null) =>
    !line
      ? undefined
      : line.new !== null
        ? newTokens?.[line.new - 1]
        : oldTokens?.[(line.old as number) - 1];

  // Which folds are open. They belong to one pair of texts, so new ones start folded.
  const [opened, setOpened] = React.useState<{ lines: Line[]; ids: number[] }>({ lines, ids: [] });
  const openIds = opened.lines === lines ? opened.ids : [];

  React.useEffect(() => {
    const element = root.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setNarrow(entry.contentRect.width < SPLIT_FROM);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const renderLines = (section: Section, revealed: boolean) => {
    const rowClass = cn(
      "leading-6",
      revealed &&
        "transition-opacity duration-(--duration-slow) ease-(--ease-smooth) starting:opacity-0",
    );
    if (!split)
      return section.lines.map((line) => (
        <tr key={`${line.old}-${line.new}`} data-type={line.type} className={rowClass}>
          <NumberCell line={line} side="old" />
          <NumberCell line={line} side="new" />
          <CodeCell line={line} tokens={tokensOf(line)} />
        </tr>
      ));
    return sideBySide(section.lines).map(([left, right]) => (
      <tr
        key={`${left?.old}-${right?.new}`}
        data-type={left?.type === "same" ? "same" : "changed"}
        className={rowClass}
      >
        <NumberCell line={left} side="old" />
        <CodeCell line={left} side="old" tokens={tokensOf(left)} />
        <NumberCell line={right} side="new" />
        <CodeCell line={right} side="new" tokens={tokensOf(right)} />
      </tr>
    ));
  };

  return (
    <div
      ref={root}
      data-slot="diff-viewer"
      data-view={split ? "split" : "unified"}
      className={cn(
        "w-full min-w-0 overflow-hidden rounded-lg border bg-surface text-sm text-surface-foreground",
        className,
      )}
      {...props}
    >
      {!hideHeader && (
        <div className="flex min-h-11 items-center gap-3 border-b bg-muted/60 pr-1.5 pl-3.5 text-xs">
          <span className="min-w-0 truncate font-mono text-muted-foreground">
            {title ?? "Changes"}
          </span>
          <span className="mr-auto flex gap-2 font-mono font-medium tabular-nums">
            <span className="text-emerald-700 dark:text-emerald-400">
              <span aria-hidden="true">+{added}</span>
              <span className="sr-only">{added} added</span>
            </span>
            <span className="text-destructive">
              <span aria-hidden="true">−{removed}</span>
              <span className="sr-only">{removed} removed</span>
            </span>
          </span>
          {!narrow && (
            <ToggleGroup
              type="single"
              size="sm"
              aria-label="View"
              value={wanted}
              onValueChange={(next) => {
                if (!next) return;
                setUncontrolled(next as DiffView);
                onViewChange?.(next as DiffView);
              }}
            >
              <ToggleGroupItem value="unified">Unified</ToggleGroupItem>
              <ToggleGroupItem value="split">Split</ToggleGroupItem>
            </ToggleGroup>
          )}
          <CodeBlockCopyButton value={newCode} label="Copy new version" />
        </div>
      )}
      {added + removed === 0 ? (
        <p className="px-4 py-8 text-center text-muted-foreground">
          {oldCode === newCode ? "No changes" : "Only line endings changed"}
        </p>
      ) : (
        <table
          ref={table}
          tabIndex={-1}
          aria-label={title ? `Changes in ${title}` : "Changes"}
          // Selecting one side to copy it shouldn't pick up the other.
          onPointerDown={(event) => {
            const cell = (event.target as Element).closest<HTMLElement>("[data-side]");
            event.currentTarget.dataset.selecting = cell?.dataset.side ?? "";
          }}
          className={cn(
            "w-full table-fixed border-collapse font-mono text-[0.8125rem] outline-none",
            split &&
              "data-[selecting=new]:[&_td[data-side=old]]:select-none data-[selecting=old]:[&_td[data-side=new]]:select-none",
          )}
        >
          <colgroup>
            <col className="w-12" />
            {split && <col />}
            <col className="w-12" />
            <col />
          </colgroup>
          <thead className="sr-only">
            <tr>
              <th scope="col">Old line</th>
              {split && <th scope="col">Old version</th>}
              <th scope="col">New line</th>
              <th scope="col">{split ? "New version" : "Text"}</th>
            </tr>
          </thead>
          {sections.map((section) => {
            const open = !section.folded || openIds.includes(section.id);
            return (
              <tbody key={section.id}>
                {open ? (
                  renderLines(section, section.folded)
                ) : (
                  <tr>
                    <td colSpan={split ? 4 : 3} className="p-0">
                      <button
                        type="button"
                        onClick={() => {
                          setOpened({ lines, ids: [...openIds, section.id] });
                          // The button is about to go, so keep the keyboard's place.
                          table.current?.focus({ preventScroll: true });
                        }}
                        className={cn(
                          "flex h-8 w-full cursor-pointer items-center gap-2 bg-primary/6 px-4 font-sans text-xs text-muted-foreground outline-none",
                          "transition-colors duration-(--duration-fast) hover:bg-primary/12 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                        )}
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.75}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="size-3.5"
                        >
                          <path d="m5 5.5 3-3 3 3M5 10.5l3 3 3-3" />
                        </svg>
                        Show {section.lines.length} unchanged lines
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            );
          })}
        </table>
      )}
    </div>
  );
}

export { type DiffView, DiffViewer, type DiffViewerProps };
