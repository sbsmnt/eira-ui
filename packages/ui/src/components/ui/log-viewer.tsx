"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { Toggle, ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle";
import { useVirtualRows } from "@/components/ui/virtual-list";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Output from a build, a server or a container, with its terminal colours, that keeps up as
 * lines arrive.
 *
 *   <LogViewer label="Build output" lines={lines} />
 *   <LogViewer label="API" lines={[{ time: new Date(), level: "error", text: "Timed out" }]} />
 *
 * It stays at the newest line until you scroll up, then holds still and counts what arrives
 * until you jump back down. Search steps through the lines that match, or shows only those, and
 * the level buttons narrow it to errors or warnings. Levels are read from words such as ERROR
 * or [warn] when a line doesn't give its own.
 *
 * Only the lines in view are drawn, so it copes with tens of thousands. Colours come from ANSI
 * codes, the ones command-line tools print; `AnsiText` shows them outside a log, too.
 */

type LogLevel = "error" | "warn" | "info" | "debug";

type LogEntry = {
  text: string;
  /** Read from the text when it's left out. */
  level?: LogLevel;
  /** A date, shown as a time of day, or text to show as it is. */
  time?: Date | string;
  /** Keeps its place when older lines are dropped. Defaults to its number. */
  id?: string | number;
};

type LogViewerProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Oldest first. ANSI colour codes are understood. */
  lines: readonly (string | LogEntry)[];
  /** The log's accessible name. */
  label: string;
  /** Whether it starts at the newest line and stays there. Default true. */
  follow?: boolean;
  /** A number is in pixels. Default 360. */
  height?: number | string;
  /** Shows search, level and copy controls. Default true. */
  toolbar?: boolean;
  lineNumbers?: boolean;
  /** The first line's number, for when older ones have been dropped. Default 1. */
  firstLine?: number;
  /** Whether long lines start out wrapped. */
  defaultWrap?: boolean;
  /** Shown while there are no lines. */
  empty?: React.ReactNode;
};

/* -------------------------------------------------------------------------------------------- */
/* ANSI codes                                                                                   */
/* -------------------------------------------------------------------------------------------- */

type AnsiSegment = { text: string; className?: string; style?: React.CSSProperties };

const ESC = String.fromCharCode(27);
const BEL = String.fromCharCode(7);
// Colours and cursor moves, then window titles and links, then the rest.
const CODES = new RegExp(
  `${ESC}\\[([0-?]*)[ -/]*([@-~])|${ESC}\\][^${BEL}${ESC}]*(?:${BEL}|${ESC}\\\\)|${ESC}[@-Z\\\\-_]`,
  "g",
);

const textColors = [
  "text-neutral-600 dark:text-neutral-400",
  "text-red-700 dark:text-red-400",
  "text-emerald-700 dark:text-emerald-400",
  "text-amber-700 dark:text-amber-400",
  "text-blue-700 dark:text-blue-400",
  "text-fuchsia-700 dark:text-fuchsia-400",
  "text-cyan-700 dark:text-cyan-400",
  "text-neutral-700 dark:text-neutral-200",
  "text-neutral-500 dark:text-neutral-400",
  "text-red-600 dark:text-red-300",
  "text-emerald-600 dark:text-emerald-300",
  "text-amber-600 dark:text-amber-300",
  "text-blue-600 dark:text-blue-300",
  "text-fuchsia-600 dark:text-fuchsia-300",
  "text-cyan-600 dark:text-cyan-300",
  "text-foreground",
];
const fills = [
  "bg-neutral-500/25",
  "bg-red-500/25",
  "bg-emerald-500/25",
  "bg-amber-500/25",
  "bg-blue-500/25",
  "bg-fuchsia-500/25",
  "bg-cyan-500/25",
  "bg-foreground/15",
];

/** A colour by its place in the 16 named ones, or as CSS. */
type AnsiColor = number | string;
type AnsiStyle = {
  color?: AnsiColor;
  fill?: AnsiColor;
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  inverse?: boolean;
};

/** One of the 256 colours: 16 named, a 6×6×6 cube, then greys. */
function indexedColor(index: number): AnsiColor {
  if (index < 16) return index;
  if (index >= 232) {
    const grey = 8 + (index - 232) * 10;
    return `rgb(${grey} ${grey} ${grey})`;
  }
  const part = (value: number) => (value === 0 ? 0 : 55 + value * 40);
  const cube = index - 16;
  return `rgb(${part(Math.floor(cube / 36))} ${part(Math.floor(cube / 6) % 6)} ${part(cube % 6)})`;
}

function applyCodes(style: AnsiStyle, codes: number[]): AnsiStyle {
  let next = { ...style };
  for (let i = 0; i < codes.length; i++) {
    const code = codes[i] as number;
    if (code === 0) next = {};
    else if (code === 1) next.bold = true;
    else if (code === 2) next.dim = true;
    else if (code === 3) next.italic = true;
    else if (code === 4) next.underline = true;
    else if (code === 7) next.inverse = true;
    else if (code === 9) next.strike = true;
    else if (code === 22) next.bold = next.dim = false;
    else if (code === 23) next.italic = false;
    else if (code === 24) next.underline = false;
    else if (code === 27) next.inverse = false;
    else if (code === 29) next.strike = false;
    else if (code >= 30 && code <= 37) next.color = code - 30;
    else if (code >= 90 && code <= 97) next.color = code - 82;
    else if (code >= 40 && code <= 47) next.fill = code - 40;
    else if (code >= 100 && code <= 107) next.fill = code - 100;
    else if (code === 39) next.color = undefined;
    else if (code === 49) next.fill = undefined;
    else if (code === 38 || code === 48) {
      let color: AnsiColor | undefined;
      if (codes[i + 1] === 5) {
        color = indexedColor(Math.min(255, codes[i + 2] ?? 0));
        i += 2;
      } else if (codes[i + 1] === 2) {
        color = `rgb(${codes[i + 2] ?? 0} ${codes[i + 3] ?? 0} ${codes[i + 4] ?? 0})`;
        i += 4;
      }
      next[code === 38 ? "color" : "fill"] = color;
    }
  }
  return next;
}

function toSegment(text: string, style: AnsiStyle): AnsiSegment {
  const { color, fill } = style;
  const className = cn(
    typeof color === "number" && textColors[color],
    typeof fill === "number" && fills[fill % 8],
    style.bold && "font-semibold",
    style.dim && "opacity-70",
    style.italic && "italic",
    (style.underline || style.strike) && [
      style.underline && style.strike
        ? "[text-decoration:underline_line-through]"
        : style.underline
          ? "underline"
          : "line-through",
    ],
    style.inverse && "bg-foreground text-background",
  );
  const css: React.CSSProperties = {};
  // Any colour at all can be asked for, so lean it towards the text colour to stay readable.
  if (typeof color === "string" && !style.inverse)
    css.color = `color-mix(in oklab, ${color} 75%, var(--foreground))`;
  if (typeof fill === "string" && !style.inverse)
    css.backgroundColor = `color-mix(in oklab, ${fill} 35%, transparent)`;
  return {
    text,
    ...(className && { className }),
    ...(Object.keys(css).length > 0 && { style: css }),
  };
}

/** Splits a line at its ANSI codes into text with styles. Codes for anything else are dropped. */
function parseAnsi(line: string): AnsiSegment[] {
  // A progress bar redraws its line by returning to the start; only the last state matters.
  const trimmed = line.replace(/[\r\n]+$/, "");
  const source = trimmed.slice(trimmed.lastIndexOf("\r") + 1);
  const segments: AnsiSegment[] = [];
  let style: AnsiStyle = {};
  let from = 0;
  const push = (to: number) => {
    if (to > from) segments.push(toSegment(source.slice(from, to), style));
  };
  for (const match of source.matchAll(CODES)) {
    push(match.index);
    from = match.index + match[0].length;
    if (match[2] === "m") style = applyCodes(style, (match[1] ?? "").split(/[;:]/).map(Number));
  }
  push(source.length);
  return segments;
}

/** Text with its terminal colours, for a line or two outside a log. */
function AnsiText({ children }: { children: string }) {
  return parseAnsi(children).map((segment, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: segments are positional
    <span key={index} className={segment.className} style={segment.style}>
      {segment.text}
    </span>
  ));
}

/* -------------------------------------------------------------------------------------------- */
/* Lines                                                                                        */
/* -------------------------------------------------------------------------------------------- */

const levels: { value: LogLevel; label: string }[] = [
  { value: "error", label: "Errors" },
  { value: "warn", label: "Warnings" },
  { value: "info", label: "Info" },
  { value: "debug", label: "Debug" },
];

const LEVEL_WORD = /(?:^|[\s[("=])(FATAL|ERROR|ERR|WARNING|WARN|INFO|DEBUG|TRACE)(?![\w-])/;
const LEVEL_TAG = /(?:\[|level"?[=:]\s*"?)(fatal|error|err|warning|warn|info|debug|trace)\b/i;

function readLevel(text: string): LogLevel | undefined {
  const word = (LEVEL_WORD.exec(text) ?? LEVEL_TAG.exec(text))?.[1]?.toLowerCase();
  if (!word) return undefined;
  if (word === "fatal" || word.startsWith("err")) return "error";
  if (word.startsWith("warn")) return "warn";
  return word === "info" ? "info" : "debug";
}

type Parsed = { segments: AnsiSegment[]; plain: string; level?: LogLevel };

function parseLine(text: string): Parsed {
  const segments = parseAnsi(text);
  const plain = segments.map((segment) => segment.text).join("");
  return { segments, plain, level: readLevel(plain) };
}

type Row = Parsed & { number: number; id: string | number; time?: Date | string };

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  fractionalSecondDigits: 3,
});

const levelStyles: Record<LogLevel, string> = {
  error: "bg-destructive/8 before:bg-destructive",
  warn: "bg-amber-500/8 before:bg-amber-500",
  info: "before:bg-blue-500/60",
  debug: "before:bg-muted-foreground/30",
};

/** The line's text, with what's searched for marked. */
function LineText({ segments, plain, query }: { query: string } & Parsed) {
  const found: [number, number][] = [];
  if (query) {
    const lower = plain.toLowerCase();
    // A few letters change length in lower case, which would put the marks in the wrong place.
    if (lower.length === plain.length)
      for (let at = lower.indexOf(query); at !== -1; at = lower.indexOf(query, at + query.length))
        found.push([at, at + query.length]);
  }
  let offset = 0;
  return segments.map((segment) => {
    const start = offset;
    const end = start + segment.text.length;
    offset = end;
    const cuts = new Set([start, end]);
    for (const range of found) for (const cut of range) if (cut > start && cut < end) cuts.add(cut);
    const points = [...cuts].sort((a, b) => a - b);
    return (
      <span key={start} className={segment.className} style={segment.style}>
        {points.slice(0, -1).map((from, index) => {
          const to = points[index + 1] as number;
          const text = segment.text.slice(from - start, to - start);
          return found.some(([a, b]) => from >= a && to <= b) ? (
            <mark key={from} className="bg-amber-300/60 text-inherit dark:bg-amber-400/35">
              {text}
            </mark>
          ) : (
            text
          );
        })}
      </span>
    );
  });
}

const LogRow = React.memo(function LogRow({
  row,
  index,
  query,
  current,
  wrap,
  digits,
  measure,
}: {
  row: Row;
  index: number;
  query: string;
  current: boolean;
  wrap: boolean;
  /** Room for line numbers, in digits. 0 hides them. */
  digits: number;
  measure: React.Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={measure}
      data-index={index}
      data-level={row.level}
      data-current={current || undefined}
      className={cn(
        "relative flex gap-3 px-3 leading-5.5 before:absolute before:inset-y-0 before:left-0 before:w-0.5",
        "hover:bg-foreground/5 data-current:bg-amber-300/25 dark:data-current:bg-amber-400/15",
        row.level && levelStyles[row.level],
      )}
    >
      {digits > 0 && (
        <span
          aria-hidden="true"
          style={{ width: `${digits}ch` }}
          className="shrink-0 text-right text-muted-foreground/70 tabular-nums select-none"
        >
          {row.number}
        </span>
      )}
      {row.time !== undefined && (
        <span className="shrink-0 text-muted-foreground tabular-nums">
          {typeof row.time === "string" ? row.time : timeFormat.format(row.time)}
        </span>
      )}
      <span className={wrap ? "min-w-0 break-words whitespace-pre-wrap" : "whitespace-pre"}>
        {row.plain ? <LineText {...row} query={query} /> : "\u200b"}
      </span>
    </div>
  );
});

const iconProps = {
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function StepButton({ d, ...props }: React.ComponentProps<"button"> & { d: string }) {
  return (
    <button
      type="button"
      className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none transition-colors duration-(--duration-fast) hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
      {...props}
    >
      <svg aria-hidden="true" {...iconProps} className="size-4">
        <path d={d} />
      </svg>
    </button>
  );
}

/** Closer to the end than this many pixels counts as being there. */
const NEAR = 24;

function LogViewer({
  lines,
  label,
  follow = true,
  height = 360,
  toolbar = true,
  lineNumbers = true,
  firstLine = 1,
  defaultWrap = false,
  empty = "Waiting for output…",
  className,
  ...props
}: LogViewerProps) {
  const scroller = React.useRef<HTMLDivElement>(null);
  const [search, setSearch] = React.useState("");
  const [only, setOnly] = React.useState(false);
  const [shownLevels, setShownLevels] = React.useState<string[]>([]);
  const [wrap, setWrap] = React.useState(defaultWrap);
  // The number of the match being looked at, which stays right as lines arrive.
  const [current, setCurrent] = React.useState<number | null>(null);
  // Whether it's holding on to the newest line, and the newest there was when it let go.
  const [following, setFollowing] = React.useState(follow);
  const [seen, setSeen] = React.useState(firstLine + lines.length - 1);
  const query = React.useDeferredValue(search.trim().toLowerCase());

  // Lines are read once each, however often more arrive.
  const [cache] = React.useState(() => new Map<string, Parsed>());
  const rows = React.useMemo(() => {
    if (cache.size > lines.length * 2 + 1000) cache.clear();
    return lines.map((line, index): Row => {
      const entry = typeof line === "string" ? { text: line } : line;
      let parsed = cache.get(entry.text);
      if (!parsed) {
        parsed = parseLine(entry.text);
        cache.set(entry.text, parsed);
      }
      const number = firstLine + index;
      return {
        ...parsed,
        number,
        id: entry.id ?? number,
        time: entry.time,
        level: entry.level ?? parsed.level,
      };
    });
  }, [lines, firstLine, cache]);

  const counts = React.useMemo(() => {
    const result: Partial<Record<LogLevel, number>> = {};
    for (const { level } of rows) if (level) result[level] = (result[level] ?? 0) + 1;
    return result;
  }, [rows]);

  const { visible, matches } = React.useMemo(() => {
    const inLevels = rows.filter(
      (row) => shownLevels.length === 0 || (row.level && shownLevels.includes(row.level)),
    );
    if (!query) return { visible: inLevels, matches: [] };
    const found = inLevels.filter((row) => row.plain.toLowerCase().includes(query));
    return { visible: only ? found : inLevels, matches: found };
  }, [rows, shownLevels, query, only]);

  const at = matches.findIndex((row) => row.number === current);
  const last = rows.at(-1)?.number ?? 0;
  const unseen = following ? 0 : Math.max(0, last - seen);

  const list = useVirtualRows({
    count: visible.length,
    getScrollElement: () => scroller.current,
    estimateSize: 22,
    overscan: 12,
    getItemKey: (index) => visible[index]?.id ?? index,
    scrollMargin: 8,
  });

  const lastTop = React.useRef(0);
  const hold = () => {
    if (!following) return;
    setFollowing(false);
    setSeen(last);
  };

  // Rows are measured as they're drawn, so the end can move after a line arrives.
  // biome-ignore lint/correctness/useExhaustiveDependencies: these are what moves the end
  React.useLayoutEffect(() => {
    const element = scroller.current;
    if (!following || !element) return;
    const { scrollTop, scrollHeight, clientHeight } = element;
    // Scrolled up just now, and the browser hasn't said so yet.
    if (scrollTop < lastTop.current - 1 && scrollHeight - scrollTop - clientHeight > NEAR * 2) {
      hold();
      return;
    }
    element.scrollTop = scrollHeight;
    lastTop.current = element.scrollTop;
  }, [following, list.total, last, wrap]);

  const goTo = (number: number | undefined) => {
    if (number === undefined) return;
    setCurrent(number);
    hold();
    const index = visible.findIndex((row) => row.number === number);
    if (index >= 0) list.virtualizer.scrollToIndex(index, { align: "center" });
  };

  // A new search goes to its first match, but lines arriving later don't move it.
  const searched = React.useRef("");
  React.useEffect(() => {
    if (searched.current === query) return;
    searched.current = query;
    if (query) goTo(matches[0]?.number);
    else setCurrent(null);
  });

  const step = (by: number) => {
    if (matches.length === 0) return;
    goTo(matches[(Math.max(at, by < 0 ? 0 : -1) + by + matches.length) % matches.length]?.number);
  };

  const present = levels.filter(({ value }) => counts[value]);

  return (
    <div
      data-slot="log-viewer"
      data-following={following || undefined}
      className={cn(
        "relative w-full min-w-0 overflow-hidden rounded-lg border bg-surface text-surface-foreground",
        className,
      )}
      {...props}
    >
      {toolbar && (
        <div className="flex flex-wrap items-center gap-x-1 gap-y-1.5 border-b py-1.5 pr-1.5 pl-3">
          <div className="flex min-w-48 flex-1 items-center gap-1">
            <svg
              aria-hidden="true"
              {...iconProps}
              className="size-4 shrink-0 text-muted-foreground"
            >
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
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  step(event.shiftKey ? -1 : 1);
                } else if (event.key === "Escape" && search) {
                  event.preventDefault();
                  setSearch("");
                }
              }}
              className="h-8 min-w-0 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground"
            />
            <span role="status" className="px-1 text-xs text-muted-foreground tabular-nums">
              {query && (matches.length > 0 ? `${at + 1} of ${matches.length}` : "No matches")}
            </span>
            {query && (
              <>
                <StepButton
                  d="m4 10 4-4 4 4"
                  aria-label="Previous match"
                  disabled={matches.length < 2}
                  onClick={() => step(-1)}
                />
                <StepButton
                  d="m4 6 4 4 4-4"
                  aria-label="Next match"
                  disabled={matches.length < 2}
                  onClick={() => step(1)}
                />
                <Toggle size="sm" pressed={only} onPressedChange={setOnly}>
                  Only matches
                </Toggle>
              </>
            )}
          </div>
          <div className="flex items-center gap-1">
            {present.length > 0 && (
              <ToggleGroup
                type="multiple"
                size="sm"
                aria-label="Show only"
                value={shownLevels}
                onValueChange={setShownLevels}
              >
                {present.map(({ value, label: name }) => (
                  <ToggleGroupItem
                    key={value}
                    value={value}
                    aria-label={`${name}, ${counts[value]}`}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 rounded-full",
                        value === "error" && "bg-destructive",
                        value === "warn" && "bg-amber-500",
                        value === "info" && "bg-blue-500",
                        value === "debug" && "bg-muted-foreground/50",
                      )}
                    />
                    <span className="tabular-nums">{counts[value]}</span>
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            )}
            <Toggle size="sm" aria-label="Wrap long lines" pressed={wrap} onPressedChange={setWrap}>
              <svg aria-hidden="true" {...iconProps} className="size-4">
                <path d="M2 4h12M2 8h9.5a2.25 2.25 0 0 1 0 4.5H8M2 12h2.5M9.5 10.75 7.75 12.5l1.75 1.75" />
              </svg>
            </Toggle>
            <CopyButton
              value={() => visible.map((row) => row.plain).join("\n")}
              label="Copy lines"
              className="size-8 text-muted-foreground"
            />
          </div>
        </div>
      )}
      <div
        ref={scroller}
        role="log"
        aria-label={label}
        // Lines can pour in, and scrolling draws old ones again, so none are read out by themselves.
        aria-live="off"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: lets the keyboard scroll it
        tabIndex={0}
        onScroll={(event) => {
          const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
          // Only going up lets go of the end. It also drifts away for a moment as lines arrive.
          if (scrollHeight - scrollTop - clientHeight <= NEAR) setFollowing(true);
          else if (scrollTop < lastTop.current - 1) hold();
          lastTop.current = scrollTop;
        }}
        style={{ height }}
        className="overflow-auto overscroll-contain py-2 font-mono text-[0.8125rem] outline-none [overflow-anchor:none] focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        {visible.length === 0 ? (
          <p className="grid h-full place-items-center px-4 font-sans text-sm text-muted-foreground">
            {rows.length === 0 ? empty : "No lines to show"}
          </p>
        ) : (
          <div
            style={{ paddingTop: list.before, paddingBottom: list.after }}
            className={wrap ? undefined : "w-max min-w-full"}
          >
            {list.rows.map((item) => {
              const row = visible[item.index];
              return (
                row && (
                  <LogRow
                    key={item.key}
                    row={row}
                    index={item.index}
                    query={query}
                    current={row.number === current}
                    wrap={wrap}
                    digits={lineNumbers ? Math.max(2, String(last).length) : 0}
                    measure={list.measure}
                  />
                )
              );
            })}
          </div>
        )}
      </div>
      <AnimatePresence>
        {!following && visible.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={spring.snappy}
            className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center"
          >
            <button
              type="button"
              onClick={() => {
                lastTop.current = 0;
                setFollowing(true);
                scroller.current?.focus({ preventScroll: true });
              }}
              className="pointer-events-auto flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-foreground px-3 text-xs font-medium text-background tabular-nums shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <svg aria-hidden="true" {...iconProps} className="size-3.5">
                <path d="M8 3v10M4 9l4 4 4-4" />
              </svg>
              {unseen > 0 ? `${unseen} new ${unseen === 1 ? "line" : "lines"}` : "Jump to latest"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export {
  type AnsiSegment,
  AnsiText,
  type LogEntry,
  type LogLevel,
  LogViewer,
  type LogViewerProps,
  parseAnsi,
};
