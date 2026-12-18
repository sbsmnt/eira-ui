// biome-ignore-all lint/a11y/useFocusableInteractive: the tree itself has focus and points at its rows
"use client";

import * as React from "react";
import { CopyButton, useCopyToClipboard } from "@/components/ui/copy-button";
import { useVirtualRows } from "@/components/ui/virtual-list";
import { cn } from "@/lib/utils";

/**
 * Data as a tree you can fold, search and copy from: an API response, a webhook, a log entry.
 *
 *   <JsonViewer label="Response" data={response} />
 *   <JsonViewer label="Event" data={event} defaultDepth={3} toolbar={false} maxHeight={240} />
 *
 * Objects and lists fold with a click, or with the Right and Left arrow keys. Point at a row to
 * copy its value or its path, such as `orders[2].id`, or press ⌘C or Ctrl+C on it. Searching
 * looks at names and values, opens whatever hides a match, and Enter steps through them. Large
 * data stays fast, because only the rows in view are drawn.
 *
 * Pass data, not text: for a string of JSON, pass `JSON.parse(text)`. Dates, undefined,
 * functions and objects that contain themselves are shown rather than breaking it.
 */

type JsonViewerProps = Omit<React.ComponentProps<"div">, "children"> & {
  data: unknown;
  /** The tree's accessible name. */
  label: string;
  /** How many levels start open. Default 2. */
  defaultDepth?: number;
  /** The height it scrolls at. A number is in pixels. Default 420. */
  maxHeight?: number | string;
  /** Shows search, fold and copy controls above the tree. Default true. */
  toolbar?: boolean;
  /** Letters of a long text shown before it's cut. Default 160. */
  maxStringLength?: number;
};

type Kind = "object" | "array" | "string" | "number" | "boolean" | "null" | "other";

/** One line of the tree. */
type Row = {
  id: string;
  type: "node" | "close";
  depth: number;
  /** The name or position it's under, or null for the data itself. */
  name: string | number | null;
  value: unknown;
  kind: Kind;
  /** How many things are inside an object or list. */
  size: number;
  open: boolean;
  parent: string | null;
  position: number;
  siblings: number;
};

/** More rows than this, and only those in view are drawn. */
const VIRTUAL_FROM = 200;
const MAX_MATCHES = 1000;
const ROOT = "$";

/** What JSON would make of a value, for dates and others that say so themselves. */
function plain(value: unknown): unknown {
  if (value && typeof value === "object" && "toJSON" in value && typeof value.toJSON === "function")
    try {
      return value.toJSON();
    } catch {
      return String(value);
    }
  return value;
}

function kindOf(value: unknown): Kind {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  const type = typeof value;
  if (type === "object") return "object";
  if (type === "string" || type === "boolean") return type;
  if (type === "number" || type === "bigint") return "number";
  return "other";
}

function entriesOf(value: unknown): [string | number, unknown][] {
  if (Array.isArray(value)) return value.map((item, index) => [index, item]);
  return Object.entries(value as object);
}

/** The path as you'd write it in code: orders[2]["first name"]. */
function join(path: string, name: string | number) {
  if (typeof name === "number") return `${path}[${name}]`;
  return /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(name)
    ? `${path}.${name}`
    : `${path}[${JSON.stringify(name)}]`;
}

/** Without the "$" that stands for the data itself. */
const shownPath = (path: string) => path.replace(/^\$\.?/, "") || ROOT;

function textOf(value: unknown, kind: Kind) {
  if (kind === "string") return JSON.stringify(value);
  if (typeof value === "function") return "ƒ ()";
  return String(value);
}

/** JSON text for copying. Falls back to plain text for what JSON can't hold. */
function stringify(value: unknown) {
  if (typeof value === "string") return value;
  const ancestors: unknown[] = [];
  const text = JSON.stringify(
    value,
    function (this: unknown, _key, item) {
      if (typeof item === "bigint") return String(item);
      if (item && typeof item === "object") {
        // Back up to the object this item sits in, then see whether the item is one of its own.
        while (ancestors.length > 0 && ancestors.at(-1) !== this) ancestors.pop();
        if (ancestors.includes(item)) return "[Circular]";
        ancestors.push(item);
      }
      return item;
    },
    2,
  );
  return text ?? String(value);
}

type IsOpen = (path: string, depth: number) => boolean;

/** The lines to show, given what's open. */
function flatten(data: unknown, isOpen: IsOpen) {
  const rows: Row[] = [];
  const walk = (
    raw: unknown,
    name: string | number | null,
    path: string,
    depth: number,
    parent: string | null,
    position: number,
    siblings: number,
    ancestors: unknown[],
  ) => {
    const value = plain(raw);
    const circular = ancestors.includes(value) && typeof value === "object" && value !== null;
    const kind = circular ? "other" : kindOf(value);
    const nested = kind === "object" || kind === "array";
    const inside = nested ? entriesOf(value) : [];
    const open = inside.length > 0 && isOpen(path, depth);
    const row: Row = {
      id: path,
      type: "node",
      depth,
      name,
      value: circular ? "[Circular]" : value,
      kind,
      size: inside.length,
      open,
      parent,
      position,
      siblings,
    };
    rows.push(row);
    if (!open) return;
    const within = [...ancestors, value];
    inside.forEach(([key, item], index) => {
      walk(item, key, join(path, key), depth + 1, path, index + 1, inside.length, within);
    });
    rows.push({ ...row, id: `${path}:close`, type: "close" });
  };
  walk(data, null, ROOT, 0, null, 1, 1, []);
  return rows;
}

type Match = { path: string; parents: string[] };

/** Every row whose name or value has the text in it. */
function findMatches(data: unknown, query: string) {
  const needle = query.toLowerCase();
  const matches: Match[] = [];
  const walk = (
    raw: unknown,
    name: string | number | null,
    path: string,
    parents: string[],
    ancestors: unknown[],
  ) => {
    if (matches.length >= MAX_MATCHES) return;
    const value = plain(raw);
    const kind = kindOf(value);
    const nested = kind === "object" || kind === "array";
    if (
      (typeof name === "string" && name.toLowerCase().includes(needle)) ||
      (!nested && String(value).toLowerCase().includes(needle))
    )
      matches.push({ path, parents });
    if (!nested || ancestors.includes(value)) return;
    for (const [key, item] of entriesOf(value))
      walk(item, key, join(path, key), [...parents, path], [...ancestors, value]);
  };
  walk(data, null, ROOT, [], []);
  return matches;
}

/** The text with what's searched for marked. */
function Marked({ text, query }: { text: string; query: string }) {
  if (!query) return text;
  const parts: React.ReactNode[] = [];
  const lower = text.toLowerCase();
  const needle = query.toLowerCase();
  let from = 0;
  // A few letters change length in lower case, which would put the marks in the wrong place.
  if (lower.length !== text.length) return text;
  for (let at = lower.indexOf(needle); at !== -1; at = lower.indexOf(needle, from)) {
    parts.push(
      text.slice(from, at),
      <mark key={at} className="rounded-xs bg-amber-300/60 text-inherit dark:bg-amber-400/35">
        {text.slice(at, at + needle.length)}
      </mark>,
    );
    from = at + needle.length;
  }
  return [...parts, text.slice(from)];
}

const colors: Record<Kind, string> = {
  object: "text-muted-foreground",
  array: "text-muted-foreground",
  string: "text-emerald-700 dark:text-emerald-400",
  number: "text-blue-700 dark:text-blue-400",
  boolean: "text-violet-700 dark:text-violet-400",
  null: "text-muted-foreground italic",
  other: "text-muted-foreground italic",
};

const iconProps = {
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const JsonRow = React.memo(function JsonRow({
  row,
  domId,
  index,
  active,
  current,
  query,
  whole,
  maxStringLength,
  fade,
  measure,
  onActivate,
  onToggle,
  onToggleText,
}: {
  row: Row;
  domId: string;
  index: number;
  active: boolean;
  /** Whether it's the search result being looked at. */
  current: boolean;
  query: string;
  /** Whether a long text is shown in full. */
  whole: boolean;
  maxStringLength: number;
  fade: boolean;
  measure?: React.Ref<HTMLDivElement>;
  onActivate: (id: string) => void;
  onToggle: (row: Row) => void;
  onToggleText: (id: string) => void;
}) {
  const [hovered, setHovered] = React.useState(false);
  const nested = row.kind === "object" || row.kind === "array";
  const [start, end] = row.kind === "array" ? ["[", "]"] : ["{", "}"];
  const indent = { paddingInlineStart: `calc(${row.depth} * 1.25rem + 0.375rem)` };
  const shape = cn(
    "relative flex min-h-6 items-start pr-2 leading-6",
    fade && "transition-opacity duration-(--duration-base) ease-(--ease-smooth) starting:opacity-0",
  );

  if (row.type === "close")
    return (
      <div ref={measure} data-index={index} aria-hidden="true" style={indent} className={shape}>
        <span className="pl-5 text-muted-foreground">{end}</span>
      </div>
    );

  const text = nested ? "" : textOf(row.value, row.kind);
  const long = row.kind === "string" && text.length > maxStringLength;
  const count = `${row.size} ${row.kind === "array" ? "item" : "key"}${row.size === 1 ? "" : "s"}`;

  const shown = long && !whole ? `${text.slice(0, maxStringLength)}…` : text;
  const spoken = nested ? `${row.kind === "array" ? "list" : "object"}, ${count}` : shown;

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the tree takes the keyboard
    <div
      ref={measure}
      id={domId}
      data-index={index}
      role="treeitem"
      aria-label={row.name === null ? spoken : `${row.name}: ${spoken}`}
      aria-level={row.depth + 1}
      aria-posinset={row.position}
      aria-setsize={row.siblings}
      aria-expanded={row.size > 0 ? row.open : undefined}
      aria-selected={active}
      data-active={active || undefined}
      data-current={current || undefined}
      style={indent}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onClick={() => {
        onActivate(row.id);
        // Selecting some text to copy it isn't a click on the row.
        if (row.size > 0 && !window.getSelection()?.toString()) onToggle(row);
      }}
      className={cn(
        shape,
        "rounded-sm hover:bg-foreground/5",
        row.size > 0 && "cursor-pointer",
        "data-active:bg-foreground/5 group-focus-visible/json:data-active:ring-1 group-focus-visible/json:data-active:ring-ring group-focus-visible/json:data-active:ring-inset",
        "data-current:bg-amber-300/25 dark:data-current:bg-amber-400/15",
      )}
    >
      <span aria-hidden="true" className="grid h-6 w-5 shrink-0 place-items-center">
        {row.size > 0 && (
          <svg
            aria-hidden="true"
            {...iconProps}
            className={cn(
              "size-3.5 text-muted-foreground [transition:rotate_var(--duration-slow)_var(--ease-spring)]",
              row.open && "rotate-90",
            )}
          >
            <path d="m6 4 4 4-4 4" />
          </svg>
        )}
      </span>
      <span className="min-w-0 flex-1 break-words whitespace-pre-wrap">
        {row.name !== null && (
          <>
            <span
              className={typeof row.name === "number" ? "text-muted-foreground" : "font-medium"}
            >
              {typeof row.name === "number" ? row.name : <Marked text={row.name} query={query} />}
            </span>
            <span className="text-muted-foreground">: </span>
          </>
        )}
        {nested ? (
          <span className="text-muted-foreground">
            {row.open ? start : row.size === 0 ? start + end : `${start}…${end}`}
            {row.size > 0 && <span className="pl-2 text-[0.9em] opacity-75">{count}</span>}
          </span>
        ) : (
          <span className={colors[row.kind]}>
            <Marked text={shown} query={query} />
          </span>
        )}
        {long && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(event) => {
              event.stopPropagation();
              onToggleText(row.id);
            }}
            className="ml-2 cursor-pointer font-sans text-xs font-medium text-primary hover:underline"
          >
            {whole ? "Show less" : "Show all"}
          </button>
        )}
      </span>
      {(hovered || active) && (
        // biome-ignore lint/a11y/noStaticElementInteractions: only stops the row's click
        // biome-ignore lint/a11y/useKeyWithClickEvents: the tree has its own copy shortcut
        <span
          onClick={(event) => event.stopPropagation()}
          className="sticky right-1 -my-0.5 ml-2 flex shrink-0 self-start font-sans"
        >
          {row.name !== null && (
            <CopyButton
              tabIndex={-1}
              value={shownPath(row.id)}
              label="Copy path"
              copiedLabel="Path copied"
              showLabel
              className="h-7 px-1.5 text-xs text-muted-foreground"
            />
          )}
          <CopyButton
            tabIndex={-1}
            value={() => stringify(row.value)}
            label="Copy value"
            className="size-7 text-muted-foreground"
          />
        </span>
      )}
    </div>
  );
});

function ToolbarButton({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none",
        "transition-colors duration-(--duration-fast) hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:pointer-events-none disabled:opacity-40",
        className,
      )}
      {...props}
    />
  );
}

function JsonViewer({
  data,
  label,
  defaultDepth = 2,
  maxHeight = 420,
  toolbar = true,
  maxStringLength = 160,
  className,
  ...props
}: JsonViewerProps) {
  const treeId = React.useId();
  const scroller = React.useRef<HTMLDivElement>(null);
  // What's open: everything down to `depth`, except where a row was folded or opened by hand.
  const [folds, setFolds] = React.useState<{ depth: number; changed: Map<string, boolean> }>({
    depth: defaultDepth,
    changed: new Map(),
  });
  const [wholeTexts, setWholeTexts] = React.useState<ReadonlySet<string>>(new Set());
  const [active, setActive] = React.useState<string>(ROOT);
  const [search, setSearch] = React.useState("");
  const [at, setAt] = React.useState(0);
  // Typing stays quick while large data is searched.
  const query = React.useDeferredValue(search.trim());
  const { copy, copied } = useCopyToClipboard();

  const matches = React.useMemo(() => (query ? findMatches(data, query) : []), [data, query]);
  const match = matches[at];

  const rows = React.useMemo(
    () => flatten(data, (path, depth) => folds.changed.get(path) ?? depth < folds.depth),
    [data, folds],
  );
  const indexOf = (id: string) => rows.findIndex((row) => row.id === id && row.type === "node");
  // The active row may have gone, folded away or replaced by new data.
  const activeIndex = Math.max(0, indexOf(active));
  const activeRow = rows[activeIndex] as Row;

  const virtual = rows.length > VIRTUAL_FROM;
  const list = useVirtualRows({
    count: virtual ? rows.length : 0,
    getScrollElement: () => scroller.current,
    estimateSize: 24,
    overscan: 12,
    getItemKey: (index) => rows[index]?.id ?? index,
    // The tree's own padding.
    scrollMargin: 8,
  });

  // Set by whatever moves the active row, so that it's scrolled to once it's drawn.
  const reveal = React.useRef(false);
  React.useEffect(() => {
    if (!reveal.current) return;
    reveal.current = false;
    if (virtual) list.virtualizer.scrollToIndex(activeIndex, { align: "auto" });
    else
      scroller.current
        ?.querySelector(`[data-index="${activeIndex}"]`)
        ?.scrollIntoView({ block: "nearest" });
  });

  const moveTo = (id: string) => {
    reveal.current = true;
    setActive(id);
  };

  // Opens whatever hides the match, and goes to it.
  const visited = React.useRef("");
  React.useEffect(() => {
    const visit = match ? JSON.stringify([query, at, match.path]) : "";
    // New data with the same match in it shouldn't pull you back to it.
    if (visit === visited.current) return;
    visited.current = visit;
    if (!match) return;
    setFolds((current) => {
      const changed = new Map(current.changed);
      for (const parent of match.parents) changed.set(parent, true);
      return { ...current, changed };
    });
    reveal.current = true;
    setActive(match.path);
  }, [match, query, at]);

  const toggle = React.useCallback((row: Row, open = !row.open) => {
    setFolds((current) => ({ ...current, changed: new Map(current.changed).set(row.id, open) }));
  }, []);
  const toggleText = React.useCallback((id: string) => {
    setWholeTexts((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  const step = (by: number) => {
    if (matches.length > 0) setAt((at + by + matches.length) % matches.length);
  };

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.target !== event.currentTarget) return;
    const nodes = (from: number, by: number) => {
      let next = from + by;
      while (rows[next]?.type === "close") next += by;
      return rows[next]?.id;
    };
    let to: string | undefined;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "c") {
      // Leave selected text to the browser.
      if (window.getSelection()?.toString()) return;
      event.preventDefault();
      void copy(() => stringify(activeRow.value));
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "ArrowDown") to = nodes(activeIndex, 1);
    else if (event.key === "ArrowUp") to = nodes(activeIndex, -1);
    else if (event.key === "Home") to = ROOT;
    else if (event.key === "End") to = nodes(rows.length, -1);
    else if (event.key === "ArrowRight") {
      if (activeRow.size > 0 && !activeRow.open) toggle(activeRow, true);
      else if (activeRow.open) to = nodes(activeIndex, 1);
    } else if (event.key === "ArrowLeft") {
      if (activeRow.open) toggle(activeRow, false);
      else to = activeRow.parent ?? undefined;
    } else if (event.key === "Enter" || event.key === " ") {
      if (activeRow.size > 0) toggle(activeRow);
      else toggleText(activeRow.id);
    } else return;
    event.preventDefault();
    if (to) moveTo(to);
  }

  const domId = (index: number) => `${treeId}-${index}`;
  const renderRow = (index: number, measure?: React.Ref<HTMLDivElement>) => {
    const row = rows[index];
    if (!row) return null;
    const node = row.type === "node";
    return (
      <JsonRow
        key={row.id}
        row={row}
        index={index}
        domId={domId(index)}
        active={node && index === activeIndex}
        current={node && match?.path === row.id}
        query={query}
        whole={wholeTexts.has(row.id)}
        maxStringLength={maxStringLength}
        fade={!virtual}
        measure={measure}
        onActivate={setActive}
        onToggle={toggle}
        onToggleText={toggleText}
      />
    );
  };

  return (
    <div
      data-slot="json-viewer"
      className={cn(
        "flex w-full min-w-0 flex-col overflow-hidden rounded-lg border bg-surface text-surface-foreground",
        className,
      )}
      {...props}
    >
      {toolbar && (
        <div className="flex items-center gap-1 border-b py-1.5 pr-1.5 pl-3">
          <svg aria-hidden="true" {...iconProps} className="size-4 shrink-0 text-muted-foreground">
            <circle cx="7" cy="7" r="4.5" />
            <path d="m13.5 13.5-3.2-3.2" />
          </svg>
          <input
            type="text"
            aria-label={`Search ${label}`}
            placeholder="Search"
            autoComplete="off"
            spellCheck={false}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setAt(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                step(event.shiftKey ? -1 : 1);
              } else if (event.key === "Escape" && search) {
                event.preventDefault();
                setSearch("");
              }
            }}
            className="h-7 min-w-0 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground"
          />
          <span role="status" className="px-1 text-xs text-muted-foreground tabular-nums">
            {query &&
              (matches.length > 0
                ? `${at + 1} of ${matches.length}${matches.length === MAX_MATCHES ? "+" : ""}`
                : "No matches")}
          </span>
          {query && (
            <>
              <ToolbarButton
                aria-label="Previous match"
                disabled={matches.length < 2}
                onClick={() => step(-1)}
              >
                <svg aria-hidden="true" {...iconProps} className="size-4">
                  <path d="m4 10 4-4 4 4" />
                </svg>
              </ToolbarButton>
              <ToolbarButton
                aria-label="Next match"
                disabled={matches.length < 2}
                onClick={() => step(1)}
              >
                <svg aria-hidden="true" {...iconProps} className="size-4">
                  <path d="m4 6 4 4 4-4" />
                </svg>
              </ToolbarButton>
            </>
          )}
          <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />
          <ToolbarButton
            aria-label="Open all"
            title="Open all"
            onClick={() => setFolds({ depth: Number.POSITIVE_INFINITY, changed: new Map() })}
          >
            <svg aria-hidden="true" {...iconProps} className="size-4">
              <path d="m5 5.5 3-3 3 3M5 10.5l3 3 3-3" />
            </svg>
          </ToolbarButton>
          <ToolbarButton
            aria-label="Fold all"
            title="Fold all"
            onClick={() => {
              setFolds({ depth: 1, changed: new Map() });
              setActive(ROOT);
            }}
          >
            <svg aria-hidden="true" {...iconProps} className="size-4">
              <path d="m5 2.5 3 3 3-3M5 13.5l3-3 3 3" />
            </svg>
          </ToolbarButton>
          <CopyButton
            value={() => stringify(data)}
            label="Copy all"
            className="size-7 text-muted-foreground"
          />
        </div>
      )}
      <div
        ref={scroller}
        role="tree"
        aria-label={label}
        tabIndex={0}
        aria-activedescendant={domId(activeIndex)}
        onKeyDown={handleKeyDown}
        style={{ maxHeight }}
        className="group/json overflow-auto overscroll-contain p-2 font-mono text-[0.8125rem] outline-none [overflow-anchor:none] focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        {virtual ? (
          <div role="presentation" style={{ paddingTop: list.before, paddingBottom: list.after }}>
            {list.rows.map((item) => renderRow(item.index, list.measure))}
          </div>
        ) : (
          rows.map((_, index) => renderRow(index))
        )}
      </div>
      <span role="status" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </div>
  );
}

export { JsonViewer, type JsonViewerProps };
