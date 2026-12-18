"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { duration, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Where an AI's answer came from: citations in the text, cards for the sources, and a pill
 * that gathers them all. Point at a citation and its card lights up, and the other way round.
 *
 *   <Sources sources={sources}>
 *     <p>
 *       Ferries run every hour <SourceCitation source={1} />, less often in winter
 *       <SourceCitation source={[2, 3]} variant="site" />.
 *     </p>
 *     <SourceCards />
 *   </Sources>
 *
 * Sources are numbered from 1, in the order you give them. A citation opens a preview with the
 * passage it relies on; one with several sources lets you page through them. `SourceCards`
 * lays them out as a "row" that scrolls sideways, a "grid" or a "list", and `SourceStack` is
 * the small pill. Set `loading` while the model is still searching.
 *
 * In a Chat Thread, pass `renderCitation={({ number }) => <SourceCitation source={number} />}`
 * to ChatMarkdown. Sites are marked with their first letter rather than by fetching icons
 * from somewhere, which would tell that place what was read; give `icon` to show your own.
 */

type Source = {
  title: string;
  url: string;
  /** The site's name. Default the address's domain. */
  site?: string;
  /** A line or two about the source. */
  description?: string;
  /** The passage the answer relies on, shown in a citation's preview. */
  quote?: string;
  /** When it was published, as you want it shown. */
  date?: string;
  /** Shown in place of the site's first letter, such as an `<img>` or a file icon. */
  icon?: React.ReactNode;
};

type Numbered = { source: Source; number: number };
type Active = { numbers: number[]; from: "citation" | "card" } | null;

type SourcesContextValue = {
  sources: Source[];
  active: Active;
  setActive: (active: Active) => void;
  onOpen?: (source: Source, event: React.MouseEvent<HTMLAnchorElement>) => void;
};

const SourcesContext = React.createContext<SourcesContextValue | null>(null);

function useSources(part: string) {
  const context = React.useContext(SourcesContext);
  if (!context) throw new Error(`${part} must be used within <Sources>`);
  return context;
}

type SourcesProps = React.ComponentProps<"div"> & {
  sources: Source[];
  /** Called when a source is opened. Prevent the event's default to open it your own way. */
  onOpen?: (source: Source, event: React.MouseEvent<HTMLAnchorElement>) => void;
};

/** Holds the sources, and links the citations and cards inside it. */
function Sources({ sources, onOpen, className, ...props }: SourcesProps) {
  const [active, setActive] = React.useState<Active>(null);
  const value = React.useMemo(
    () => ({ sources, active, setActive, onOpen }),
    [sources, active, onOpen],
  );
  return (
    <SourcesContext.Provider value={value}>
      <div data-slot="sources" className={cn("grid min-w-0 gap-4", className)} {...props} />
    </SourcesContext.Provider>
  );
}

function siteOf({ site, url }: Source) {
  if (site) return site;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Addresses come from a model or the web, so anything that isn't a plain link is dropped. */
function safeHref(url: string) {
  return /^(https?:|mailto:|[/#.])/i.test(url.trim()) ? url : undefined;
}

/** The same site always gets the same colour. */
function tint(site: string) {
  let hash = 0;
  for (const letter of site) hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) % 997;
  return `var(--chart-${(hash % 5) + 1})`;
}

function SourceMark({ source, className }: { source: Source; className?: string }) {
  const site = siteOf(source);
  return (
    <span
      aria-hidden="true"
      data-slot="source-mark"
      style={{ "--mark": tint(site) } as React.CSSProperties}
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-md text-[0.6875rem] font-semibold uppercase",
        source.icon
          ? "bg-muted text-muted-foreground"
          : "bg-[color-mix(in_oklab,var(--mark)_18%,var(--color-surface))] text-[color-mix(in_oklab,var(--mark)_70%,var(--color-foreground))]",
        "[&_img]:size-full [&_img]:object-cover [&_svg]:size-3.5",
        className,
      )}
    >
      {source.icon ?? site.charAt(0)}
    </span>
  );
}

type SourceLinkProps = Omit<React.ComponentProps<"a">, "href" | "target" | "rel"> & {
  source: Source;
};

function SourceLink({ source, onClick, ...props }: SourceLinkProps) {
  const { onOpen } = useSources("SourceLink");
  return (
    <a
      href={safeHref(source.url)}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onOpen?.(source, event);
      }}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Citation                                                                                     */
/* -------------------------------------------------------------------------------------------- */

const OPEN_DELAY = 250;
const CLOSE_DELAY = 200;

/** "1", "1 and 2" or "1, 2 and 3". */
function listOf(numbers: number[]) {
  if (numbers.length < 2) return numbers.join("");
  return `${numbers.slice(0, -1).join(", ")} and ${numbers.at(-1)}`;
}

/** A source as it's shown in a citation's preview. */
function SourcePreview({ source }: { source: Source }) {
  return (
    <div className="grid gap-2">
      <p className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
        <SourceMark source={source} />
        <span className="truncate">{siteOf(source)}</span>
        {source.date && <span className="ml-auto shrink-0">{source.date}</span>}
      </p>
      <SourceLink
        source={source}
        className="rounded-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        {source.title}
      </SourceLink>
      {source.quote ? (
        <blockquote className="line-clamp-5 border-l-2 border-primary/60 pl-3 text-muted-foreground">
          {source.quote}
        </blockquote>
      ) : (
        source.description && (
          <p className="line-clamp-4 text-muted-foreground">{source.description}</p>
        )
      )}
    </div>
  );
}

type SourceCitationProps = {
  /** The source's number, from 1, or several for a claim that rests on more than one. */
  source: number | number[];
  /** Show the number, or the first site's name. Default "number". */
  variant?: "number" | "site";
  className?: string;
};

/** A marker in the text that previews its source, or several. */
function SourceCitation({ source, variant = "number", className }: SourceCitationProps) {
  const { sources, active } = useSources("SourceCitation");
  const cited = [source].flat().flatMap((number): Numbered[] => {
    const found = sources[number - 1];
    return found ? [{ source: found, number }] : [];
  });
  const [first] = cited;
  // A model can cite a source that isn't there.
  if (!first) return null;

  const numbers = cited.map(({ number }) => number);
  const lit = numbers.some((number) => active?.numbers.includes(number));
  const chip = {
    "data-slot": "source-citation",
    "data-active": lit || undefined,
    "aria-label":
      cited.length > 1
        ? `Sources ${listOf(numbers)}`
        : `Source ${first.number}: ${first.source.title}`,
    className: cn(
      "mx-0.5 inline-flex h-[1.5em] min-w-[1.5em] max-w-48 -translate-y-px cursor-pointer items-center justify-center rounded-full bg-muted px-1.5 align-middle text-[0.6875rem] leading-none font-medium text-muted-foreground tabular-nums no-underline outline-none",
      "transition-[background-color,color] duration-(--duration-fast) ease-(--ease-smooth)",
      "hover:bg-primary hover:text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring data-active:bg-primary data-active:text-primary-foreground",
      className,
    ),
    children: (
      <>
        <span className="truncate">
          {variant === "site" ? siteOf(first.source) : numbers.join(", ")}
        </span>
        {variant === "site" && cited.length > 1 && (
          <span className="ml-1 shrink-0 opacity-70">+{cited.length - 1}</span>
        )}
      </>
    ),
  };

  return cited.length > 1 ? (
    <ManyCitation cited={cited} chip={chip} />
  ) : (
    <OneCitation cited={first} chip={chip} />
  );
}

type Chip = {
  "aria-label": string;
  className: string;
  children: React.ReactNode;
};

function OneCitation({ cited, chip }: { cited: Numbered; chip: Chip }) {
  const { setActive } = useSources("SourceCitation");
  return (
    <HoverCard
      openDelay={OPEN_DELAY}
      closeDelay={CLOSE_DELAY}
      onOpenChange={(open) =>
        setActive(open ? { numbers: [cited.number], from: "citation" } : null)
      }
    >
      <HoverCardTrigger asChild>
        <SourceLink source={cited.source} {...chip} />
      </HoverCardTrigger>
      <HoverCardContent side="top" className="w-80 max-w-[calc(100vw-1rem)]">
        <SourcePreview source={cited.source} />
      </HoverCardContent>
    </HoverCard>
  );
}

/**
 * Several sources need buttons to page through, which a hover card can't offer to a keyboard.
 * So this is a popover that also opens on hover, and that a click keeps open.
 */
function ManyCitation({ cited, chip }: { cited: Numbered[]; chip: Chip }) {
  const { setActive } = useSources("SourceCitation");
  const [open, setOpenState] = React.useState(false);
  const [index, setIndex] = React.useState(0);
  const pinned = React.useRef(false);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = React.useId();
  const page = Math.min(index, cited.length - 1);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const light = (next: number) =>
    setActive({ numbers: [cited[next]?.number ?? 0], from: "citation" });
  const setOpen = (next: boolean) => {
    clearTimeout(timer.current);
    if (!next) pinned.current = false;
    setOpenState(next);
    if (next) light(page);
    else setActive(null);
  };
  const go = (step: number) => {
    const next = (page + step + cited.length) % cited.length;
    setIndex(next);
    light(next);
  };
  const hover = {
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType === "touch") return;
      clearTimeout(timer.current);
      if (!open) timer.current = setTimeout(() => setOpen(true), OPEN_DELAY);
    },
    onPointerLeave: (event: React.PointerEvent) => {
      clearTimeout(timer.current);
      if (event.pointerType === "touch" || pinned.current) return;
      timer.current = setTimeout(() => setOpen(false), CLOSE_DELAY);
    },
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <button
          ref={trigger}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          onClick={() => {
            // Clicking what hovering opened keeps it, rather than closing it again.
            const keep = !pinned.current;
            pinned.current = keep;
            setOpen(keep);
          }}
          {...hover}
          {...chip}
        />
      </PopoverAnchor>
      <PopoverContent
        id={id}
        side="top"
        aria-label={chip["aria-label"]}
        className="w-80 max-w-[calc(100vw-1rem)]"
        onOpenAutoFocus={(event) => {
          // Hovering shouldn't move the focus; asking for it should.
          if (!pinned.current) event.preventDefault();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (document.activeElement === document.body) trigger.current?.focus();
        }}
        onInteractOutside={(event) => {
          if (trigger.current?.contains(event.target as Node)) event.preventDefault();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") go(1);
          else if (event.key === "ArrowLeft") go(-1);
        }}
        {...hover}
      >
        {/* All in one cell, so the panel is as tall as the tallest and never jumps. */}
        <div className="grid overflow-hidden [&>*]:col-start-1 [&>*]:row-start-1">
          {cited.map(({ source, number }, at) => (
            <div
              key={number}
              aria-hidden={at !== page || undefined}
              inert={at !== page}
              className={cn(
                "transition-[opacity,translate] duration-(--duration-base) ease-(--ease-smooth) motion-reduce:translate-x-0",
                at !== page && "pointer-events-none opacity-0",
                at < page && "-translate-x-4",
                at > page && "translate-x-4",
              )}
            >
              <SourcePreview source={source} />
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between border-t pt-2 text-xs text-muted-foreground">
          <span aria-live="polite" className="tabular-nums">
            {page + 1} of {cited.length}
          </span>
          <span className="flex gap-1">
            <ArrowButton label="Previous source" direction="left" onClick={() => go(-1)} />
            <ArrowButton label="Next source" direction="right" onClick={() => go(1)} />
          </span>
        </div>
      </PopoverContent>
    </Popover>
  );
}

type ArrowButtonProps = React.ComponentProps<"button"> & {
  label: string;
  direction: "left" | "right";
};

function ArrowButton({ label, direction, className, ...props }: ArrowButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none transition-[background-color,color,opacity] duration-(--duration-fast)",
        "hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35",
        className,
      )}
      {...props}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
      >
        <path d={direction === "left" ? "m10 4-4 4 4 4" : "m6 4 4 4-4 4"} />
      </svg>
    </button>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Cards                                                                                        */
/* -------------------------------------------------------------------------------------------- */

type SourceLayout = "row" | "grid" | "list";

type SourceCardsProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** A "row" that scrolls sideways, a "grid", or a compact "list". Default "row". */
  layout?: SourceLayout;
  /** How many to show before a "Show all" button. Default all of them in a row, otherwise 4. */
  max?: number;
  /** The heading above them. Default "Sources". */
  label?: string;
  /** Still searching: placeholders follow the sources found so far. */
  loading?: boolean;
};

const listLayouts: Record<SourceLayout, string> = {
  row: "-m-1 flex snap-x scroll-px-1 gap-2 overflow-x-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>li]:w-60 [&>li]:shrink-0 [&>li]:snap-start",
  grid: "grid gap-2 sm:grid-cols-2",
  list: "grid gap-0.5",
};

/** The sources as cards, numbered to match the citations. */
function SourceCards({
  layout = "row",
  max = layout === "row" ? Number.POSITIVE_INFINITY : 4,
  label = "Sources",
  loading = false,
  className,
  ...props
}: SourceCardsProps) {
  const { sources, active } = useSources("SourceCards");
  const reduced = useReducedMotionConfig();
  const [expanded, setExpanded] = React.useState(false);
  const [edges, setEdges] = React.useState({ start: true, end: true });
  const list = React.useRef<HTMLUListElement>(null);
  const id = React.useId();
  const row = layout === "row";
  const shown = expanded ? sources : sources.slice(0, max);
  const placeholders = loading ? Math.max(1, 3 - shown.length) : 0;

  const measure = React.useCallback(() => {
    const element = list.current;
    if (!element) return;
    const start = element.scrollLeft <= 4;
    const end = element.scrollLeft + element.clientWidth >= element.scrollWidth - 4;
    setEdges((was) => (was.start === start && was.end === end ? was : { start, end }));
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: more cards change what overflows
  React.useEffect(() => {
    const element = list.current;
    if (!row || !element) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [row, measure, shown.length, placeholders]);

  // Bring a cited card into view by moving the row only, never the page.
  const cited = active?.from === "citation" ? active.numbers[0] : undefined;
  React.useEffect(() => {
    const element = list.current;
    const card = cited && element?.children[cited - 1];
    if (!row || !element || !(card instanceof HTMLElement)) return;
    const outer = element.getBoundingClientRect();
    const inner = card.getBoundingClientRect();
    const by =
      inner.left < outer.left
        ? inner.left - outer.left - 4
        : inner.right > outer.right
          ? inner.right - outer.right + 4
          : 0;
    if (by) element.scrollBy?.({ left: by, behavior: reduced ? "auto" : "smooth" });
  }, [cited, row, reduced]);

  if (sources.length === 0 && !loading) return null;

  const scroll = (side: 1 | -1) =>
    list.current?.scrollBy({
      left: side * list.current.clientWidth * 0.8,
      behavior: reduced ? "auto" : "smooth",
    });

  return (
    <section
      data-slot="source-cards"
      data-layout={layout}
      aria-labelledby={id}
      aria-busy={loading || undefined}
      className={cn("grid min-w-0 gap-2", className)}
      {...props}
    >
      <div className="flex h-7 items-center gap-2 text-xs text-muted-foreground">
        <h3 id={id} className="font-medium">
          {label}
        </h3>
        {sources.length > 0 && <span className="tabular-nums">{sources.length}</span>}
        {row && !(edges.start && edges.end) && (
          <span className="ml-auto flex gap-1">
            <ArrowButton
              label="Scroll back"
              direction="left"
              disabled={edges.start}
              onClick={() => scroll(-1)}
            />
            <ArrowButton
              label="Scroll on"
              direction="right"
              disabled={edges.end}
              onClick={() => scroll(1)}
            />
          </span>
        )}
      </div>
      <ul
        ref={list}
        onScroll={row ? measure : undefined}
        className={cn(
          listLayouts[layout],
          row && !edges.end && "mask-r-from-[calc(100%-2rem)]",
          row && !edges.start && "mask-l-from-[calc(100%-2rem)]",
        )}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((source, index) => (
            <motion.li
              // The same page can be cited twice.
              // biome-ignore lint/suspicious/noArrayIndexKey: a source's number is its position
              key={`${index}-${source.url}`}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: spring.smooth }}
              exit={{ opacity: 0, transition: { duration: duration.fast } }}
            >
              <SourceCard source={source} number={index + 1} compact={layout === "list"} />
            </motion.li>
          ))}
        </AnimatePresence>
        {Array.from({ length: placeholders }, (_, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: placeholders are all alike
            key={index}
            aria-hidden="true"
            data-slot="source-placeholder"
            className={cn(
              "grid animate-pulse content-start gap-2.5 motion-reduce:animate-none",
              layout === "list" ? "px-2 py-3" : "min-h-24 rounded-lg border p-3",
            )}
          >
            <span className="h-3 w-1/2 rounded-full bg-muted" />
            {layout !== "list" && <span className="h-3 w-11/12 rounded-full bg-muted" />}
            {layout !== "list" && <span className="h-3 w-2/3 rounded-full bg-muted" />}
          </li>
        ))}
      </ul>
      {sources.length > max && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="w-fit cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-muted-foreground outline-none transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {expanded ? "Show fewer" : `Show all ${sources.length}`}
        </button>
      )}
      <span role="status" className="sr-only">
        {loading ? "Searching for sources" : ""}
      </span>
    </section>
  );
}

type SourceCardProps = Numbered & { compact?: boolean };

function SourceCard({ source, number, compact = false }: SourceCardProps) {
  const { active, setActive } = useSources("SourceCard");
  const lit = active?.numbers.includes(number) ?? false;
  const dimmed = active?.from === "citation" && !lit;
  const point = () => setActive({ numbers: [number], from: "card" });
  const site = siteOf(source);
  return (
    <SourceLink
      source={source}
      data-slot="source-card"
      data-active={lit || undefined}
      onPointerEnter={(event) => event.pointerType !== "touch" && point()}
      onPointerLeave={() => setActive(null)}
      onFocus={point}
      onBlur={() => setActive(null)}
      className={cn(
        "h-full text-xs outline-none transition-[background-color,border-color,box-shadow,opacity,translate] duration-(--duration-base) ease-(--ease-smooth) focus-visible:ring-2 focus-visible:ring-ring",
        compact
          ? "flex items-center gap-2.5 rounded-md px-2 py-2 hover:bg-accent data-active:bg-accent"
          : "grid content-start gap-1.5 rounded-lg border bg-surface p-3 hover:-translate-y-0.5 hover:border-foreground/20 motion-reduce:hover:translate-y-0 data-active:border-primary data-active:shadow-sm",
        dimmed && "opacity-50",
      )}
    >
      {compact ? (
        <>
          <span className="w-4 shrink-0 text-right text-muted-foreground tabular-nums">
            {number}
          </span>
          <SourceMark source={source} />
          <span className="min-w-0 truncate text-sm font-medium text-foreground">
            {source.title}
          </span>
          <span className="ml-auto max-w-32 shrink-0 truncate text-muted-foreground">{site}</span>
        </>
      ) : (
        <>
          <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
            <SourceMark source={source} />
            <span className="truncate">{site}</span>
            <span className="ml-auto tabular-nums">{number}</span>
          </span>
          <span className="line-clamp-2 text-sm leading-snug font-medium text-foreground">
            {source.title}
          </span>
          {source.description && (
            <span className="line-clamp-2 leading-relaxed text-muted-foreground">
              {source.description}
            </span>
          )}
          {source.date && <span className="text-muted-foreground">{source.date}</span>}
        </>
      )}
    </SourceLink>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Stack                                                                                        */
/* -------------------------------------------------------------------------------------------- */

type SourceStackProps = Omit<React.ComponentProps<"button">, "children"> & {
  /** What the pill says. Default "3 sources". */
  label?: string;
};

/** A small pill with the sites' marks overlapping, that opens the whole list. */
function SourceStack({ label, className, ...props }: SourceStackProps) {
  const { sources } = useSources("SourceStack");
  // One mark per site, however many of its pages were read.
  const sites = [...new Map(sources.map((source) => [siteOf(source), source])).values()];
  if (sources.length === 0) return null;
  const text = label ?? `${sources.length} ${sources.length === 1 ? "source" : "sources"}`;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="source-stack"
          className={cn(
            "group inline-flex h-8 w-fit cursor-pointer items-center gap-2 rounded-full border bg-surface pr-3 pl-1.5 text-xs font-medium outline-none",
            "transition-colors duration-(--duration-fast) hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent",
            className,
          )}
          {...props}
        >
          <span className="flex">
            {sites.slice(0, 3).map((source, index) => (
              <SourceMark
                key={siteOf(source)}
                source={source}
                className={cn(
                  "rounded-full ring-2 ring-surface [transition:margin_var(--duration-slow)_var(--ease-spring)]",
                  index > 0 && "-ml-1.5 group-hover:-ml-0.5 motion-reduce:group-hover:-ml-1.5",
                )}
              />
            ))}
          </span>
          {text}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={text}
        className="max-h-80 w-96 max-w-[calc(100vw-1rem)] overflow-y-auto p-1.5"
      >
        <ul className="grid gap-0.5">
          {sources.map((source, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a source's number is its position
            <li key={`${index}-${source.url}`} className="min-w-0">
              <SourceCard source={source} number={index + 1} compact />
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

export {
  type Source,
  SourceCards,
  type SourceCardsProps,
  SourceCitation,
  type SourceCitationProps,
  SourceStack,
  type SourceStackProps,
  Sources,
  type SourcesProps,
};
