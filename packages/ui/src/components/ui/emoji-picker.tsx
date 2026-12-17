"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { duration, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A searchable panel of emoji by category, with recent picks and skin tones.
 *
 *   <EmojiPicker onSelect={(emoji) => insert(emoji)} />
 *   <EmojiPickerPopover onSelect={(emoji) => insertText(inputRef.current, emoji)} />
 *
 * Type to search by name, or jump between categories from the bar, whose marker follows
 * as you scroll. Arrow keys move through the grid, and Enter picks. Picks are remembered
 * under Recent, and the skin tone chosen applies to every emoji that takes one; both are
 * kept in localStorage. The emoji list, about 1,900 from Unicode 15.1, loads only when a
 * picker first shows. `insertText` puts an emoji, or any text, at the caret of an input or
 * textarea and lets React know, so it works with controlled inputs too.
 */

type Emoji = {
  emoji: string;
  name: string;
  /** Whether it takes a skin tone. */
  tones: boolean;
};

type EmojiGroup = { id: string; label: string; icon: string; emojis: Emoji[] };

const groupIcons: Record<string, string> = {
  smileys: "😀",
  people: "👋",
  nature: "🐻",
  food: "🍔",
  travel: "✈️",
  activities: "⚽",
  objects: "💡",
  symbols: "💟",
  flags: "🏁",
};

/** Skin tone modifiers, from none to the darkest. */
const toneModifiers = ["", "\u{1F3FB}", "\u{1F3FC}", "\u{1F3FD}", "\u{1F3FE}", "\u{1F3FF}"];
const toneNames = ["Default", "Light", "Medium-light", "Medium", "Medium-dark", "Dark"];

/** An emoji in a skin tone, spelled as Unicode does: the tone follows its first character. */
function applyTone(emoji: string, tone: number) {
  const modifier = toneModifiers[tone];
  if (!modifier) return emoji;
  const [first, ...rest] = Array.from(emoji);
  const tail = rest[0] === "️" ? rest.slice(1) : rest;
  return [first, modifier, ...tail].join("");
}

/** How well a name matches a search, lower being better: the whole name, its start, a word's start, anywhere. */
function rank(name: string, phrase: string, words: string[]) {
  if (name === phrase) return 0;
  if (name.startsWith(phrase)) return 1;
  const starts = name.split(/[\s:-]+/);
  if (words.every((word) => starts.some((part) => part.startsWith(word)))) return 2;
  return 3;
}

let loaded: Promise<EmojiGroup[]> | null = null;

/** Loads and unpacks the emoji list once, on first use. */
function loadGroups() {
  loaded ??= import("@/components/ui/emoji-data").then(({ emojiGroupData }) =>
    emojiGroupData.map((group) => ({
      id: group.id,
      label: group.label,
      icon: groupIcons[group.id] ?? "",
      emojis: group.list.split("|").map((entry) => {
        const space = entry.indexOf(" ");
        const head = entry.slice(0, space);
        const tones = head.endsWith("+");
        return { emoji: tones ? head.slice(0, -1) : head, name: entry.slice(space + 1), tones };
      }),
    })),
  );
  return loaded;
}

function useGroups() {
  const [groups, setGroups] = React.useState<EmojiGroup[] | null>(null);
  React.useEffect(() => {
    let live = true;
    loadGroups().then((next) => live && setGroups(next));
    return () => {
      live = false;
    };
  }, []);
  return groups;
}

/** A value kept in localStorage, read after mounting so server and browser agree. */
function useStored<T>(key: string | null, fallback: T) {
  const [value, setValue] = React.useState(fallback);
  React.useEffect(() => {
    if (!key) return;
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw) as T);
    } catch {
      // Unreadable storage leaves the fallback.
    }
  }, [key]);
  const set = React.useCallback(
    (next: T) => {
      setValue(next);
      if (!key) return;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Private modes may refuse to store; the value still holds for this visit.
      }
    },
    [key],
  );
  return [value, set] as const;
}

/**
 * Puts text at the caret of an input or textarea, replacing any selection, and fires an
 * input event so React's onChange sees it.
 */
function insertText(element: HTMLInputElement | HTMLTextAreaElement | null, text: string) {
  if (!element) return;
  const start = element.selectionStart ?? element.value.length;
  const end = element.selectionEnd ?? start;
  element.focus();
  element.setRangeText(text, start, end, "end");
  element.dispatchEvent(new Event("input", { bubbles: true }));
}

type EmojiPickerProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
  /** Called with the emoji picked, in the chosen skin tone, and its details. */
  onSelect?: (emoji: string, details: Emoji) => void;
  /** Where recent picks and the skin tone are kept; null keeps them for this visit only. */
  storageKey?: string | null;
  /** Emoji in a row. Default 8. */
  columns?: number;
  /** Focus the search field when the picker shows. Default true. */
  autoFocus?: boolean;
};

const RECENT_LIMIT = 24;

function EmojiPicker({
  onSelect,
  storageKey = "eira-emoji",
  columns = 8,
  autoFocus = true,
  className,
  ...props
}: EmojiPickerProps) {
  const reduced = useReducedMotionConfig();
  const groups = useGroups();
  const [query, setQuery] = React.useState("");
  const [recent, setRecent] = useStored<string[]>(storageKey && `${storageKey}-recent`, []);
  const [tone, setTone] = useStored<number>(storageKey && `${storageKey}-tone`, 0);
  const [choosingTone, setChoosingTone] = React.useState(false);
  const [preview, setPreview] = React.useState<Emoji | null>(null);
  const [activeGroup, setActiveGroup] = React.useState<string | null>(null);
  const [cursor, setCursor] = React.useState(0);
  const scroller = React.useRef<HTMLDivElement>(null);
  const search = React.useRef<HTMLInputElement>(null);
  const id = React.useId();

  const byEmoji = React.useMemo(() => {
    const map = new Map<string, Emoji>();
    for (const group of groups ?? []) for (const emoji of group.emojis) map.set(emoji.emoji, emoji);
    return map;
  }, [groups]);

  // The sections shown: search results, or Recent followed by every category.
  const sections = React.useMemo(() => {
    if (!groups) return [];
    const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (words.length > 0) {
      const phrase = words.join(" ");
      const results = groups
        .flatMap((group) => group.emojis)
        .filter((emoji) => words.every((word) => emoji.name.includes(word)))
        .map((emoji, order) => ({ emoji, order, rank: rank(emoji.name, phrase, words) }))
        // Best match first, so Enter picks "fire" for fire rather than "heart on fire".
        .sort((a, b) => a.rank - b.rank || a.order - b.order)
        .map(({ emoji }) => emoji);
      return [{ id: "results", label: "Results", icon: "", emojis: results }];
    }
    const recents = recent
      .map((emoji) => byEmoji.get(emoji))
      .filter((emoji): emoji is Emoji => Boolean(emoji));
    return recents.length > 0
      ? [{ id: "recent", label: "Recently used", icon: "🕘", emojis: recents }, ...groups]
      : groups;
  }, [groups, query, recent, byEmoji]);

  const flat = React.useMemo(() => sections.flatMap((section) => section.emojis), [sections]);

  React.useEffect(() => {
    if (autoFocus && groups) search.current?.focus({ preventScroll: true });
  }, [autoFocus, groups]);

  // Keep the category bar's marker on the section at the top of the scroll area.
  const onScroll = () => {
    const area = scroller.current;
    if (!area || query) return;
    const top = area.getBoundingClientRect().top;
    let current = sections[0]?.id ?? null;
    for (const section of area.querySelectorAll<HTMLElement>("[data-emoji-section]")) {
      if (section.getBoundingClientRect().top - top <= 8)
        current = section.dataset.emojiSection ?? current;
    }
    setActiveGroup(current);
  };
  React.useEffect(() => {
    if (!query) setActiveGroup(sections[0]?.id ?? null);
  }, [sections, query]);

  const jumpTo = (groupId: string) => {
    setQuery("");
    requestAnimationFrame(() => {
      const section = scroller.current?.querySelector<HTMLElement>(
        `[data-emoji-section="${groupId}"]`,
      );
      if (section && scroller.current) {
        scroller.current.scrollTo({
          top: section.offsetTop,
          behavior: reduced ? "auto" : "smooth",
        });
        setActiveGroup(groupId);
      }
    });
  };

  const pick = (emoji: Emoji) => {
    const shown = emoji.tones ? applyTone(emoji.emoji, tone) : emoji.emoji;
    setRecent(
      [emoji.emoji, ...recent.filter((item) => item !== emoji.emoji)].slice(0, RECENT_LIMIT),
    );
    onSelect?.(shown, emoji);
  };

  const focusCell = (index: number) => {
    const next = Math.max(0, Math.min(flat.length - 1, index));
    setCursor(next);
    scroller.current?.querySelector<HTMLElement>(`[data-emoji-index="${next}"]`)?.focus();
  };

  const onGridKeyDown = (event: React.KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: columns,
      ArrowUp: -columns,
    };
    const move = moves[event.key];
    if (move === undefined) return;
    event.preventDefault();
    // Moving up from the first row goes back to the search field.
    if (cursor + move < 0) {
      search.current?.focus();
      return;
    }
    focusCell(cursor + move);
  };

  let index = -1;
  const toneSample = applyTone("✋", tone);

  return (
    <div
      data-slot="emoji-picker"
      className={cn(
        "flex w-[22rem] max-w-full flex-col overflow-hidden rounded-lg border bg-surface text-surface-foreground",
        className,
      )}
      {...props}
    >
      <div className="flex items-center gap-2 p-2 pb-1">
        <div className="relative flex-1">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
          >
            <path d="m21 21-4.34-4.34M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z" />
          </svg>
          <input
            ref={search}
            type="search"
            aria-label="Search emoji"
            aria-controls={`${id}-grid`}
            placeholder="Search emoji"
            value={query}
            onChange={(event) => {
              setQuery(event.currentTarget.value);
              setCursor(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" && flat.length > 0) {
                event.preventDefault();
                focusCell(0);
              } else if (event.key === "Enter" && query && flat[0]) {
                event.preventDefault();
                pick(flat[0]);
              }
            }}
            className="h-8 w-full rounded-md border bg-background pr-2 pl-8 text-sm outline-none transition-[border-color,box-shadow] duration-(--duration-fast) placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
        <div className="relative flex items-center">
          <AnimatePresence initial={false} mode="popLayout">
            {choosingTone ? (
              <motion.div
                key="tones"
                role="radiogroup"
                aria-label="Skin tone"
                initial={reduced ? false : { opacity: 0, width: 32 }}
                animate={{ opacity: 1, width: "auto", transition: spring.snappy }}
                exit={{ opacity: 0, transition: { duration: duration.fast } }}
                className="flex items-center overflow-hidden rounded-md border bg-background"
              >
                {toneModifiers.map((_, value) => (
                  // biome-ignore lint/a11y/useSemanticElements: a row of emoji buttons, not form radios
                  <button
                    // biome-ignore lint/suspicious/noArrayIndexKey: tones are positional
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={tone === value}
                    aria-label={toneNames[value]}
                    onClick={() => {
                      setTone(value);
                      setChoosingTone(false);
                    }}
                    className={cn(
                      "grid size-8 place-items-center text-lg outline-none transition-transform duration-(--duration-fast) ease-(--ease-spring) hover:scale-125 focus-visible:bg-accent",
                      tone === value && "bg-accent",
                    )}
                  >
                    {applyTone("✋", value)}
                  </button>
                ))}
              </motion.div>
            ) : (
              <motion.button
                key="tone"
                type="button"
                aria-label={`Skin tone: ${toneNames[tone]}`}
                initial={reduced ? false : { opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={() => setChoosingTone(true)}
                className="grid size-8 place-items-center rounded-md border bg-background text-lg outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              >
                {toneSample}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      <nav
        aria-label="Emoji categories"
        className="flex items-center justify-between border-b px-2"
      >
        {[
          ...(recent.length > 0 ? [{ id: "recent", label: "Recently used", icon: "🕘" }] : []),
          ...(groups ?? []),
        ].map((group) => {
          const active = !query && activeGroup === group.id;
          return (
            <button
              key={group.id}
              type="button"
              aria-label={group.label}
              aria-current={active || undefined}
              title={group.label}
              onClick={() => jumpTo(group.id)}
              className={cn(
                "relative grid size-8 place-items-center text-base outline-none transition-[filter,opacity] duration-(--duration-fast) focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-ring",
                active ? "" : "opacity-50 grayscale hover:opacity-90 hover:grayscale-0",
              )}
            >
              <span aria-hidden="true">{group.icon}</span>
              {active && (
                <motion.span
                  layoutId={`${id}-category`}
                  className="absolute inset-x-1.5 -bottom-px h-0.5 rounded-full bg-primary"
                  transition={reduced ? { duration: 0 } : spring.snappy}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* biome-ignore lint/a11y/noStaticElementInteractions: arrow keys pressed on the emoji buttons inside, handled once here */}
      <div
        ref={scroller}
        id={`${id}-grid`}
        onScroll={onScroll}
        onKeyDown={onGridKeyDown}
        className="relative h-72 overflow-y-auto overscroll-contain px-2 pb-2"
      >
        {!groups ? (
          <div
            className="grid gap-1 pt-3"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns * 5 }, (_, cell) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: placeholders
                key={cell}
                className="aspect-square animate-pulse rounded-md bg-muted"
              />
            ))}
          </div>
        ) : flat.length === 0 ? (
          <p className="grid h-full place-items-center text-sm text-muted-foreground">
            No emoji found.
          </p>
        ) : (
          sections.map((section) => (
            <section
              key={section.id}
              data-emoji-section={section.id}
              aria-label={section.label}
              // Off-screen categories skip layout and paint until scrolled near.
              className="[contain-intrinsic-size:auto_20rem] [content-visibility:auto]"
            >
              <h3 className="sticky top-0 z-10 bg-surface/95 pt-2 pb-1 text-xs font-medium text-muted-foreground backdrop-blur-sm">
                {section.label}
              </h3>
              <div
                className="grid gap-0.5"
                style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
              >
                {section.emojis.map((emoji) => {
                  index += 1;
                  const position = index;
                  const shown = emoji.tones ? applyTone(emoji.emoji, tone) : emoji.emoji;
                  return (
                    <button
                      key={`${section.id}-${emoji.emoji}`}
                      type="button"
                      data-emoji-index={position}
                      tabIndex={position === cursor ? 0 : -1}
                      aria-label={emoji.name}
                      onClick={() => pick(emoji)}
                      onFocus={() => {
                        setCursor(position);
                        setPreview(emoji);
                      }}
                      onPointerEnter={() => setPreview(emoji)}
                      className="grid aspect-square place-items-center rounded-md text-2xl leading-none outline-none transition-[background-color,scale] duration-(--duration-fast) ease-(--ease-spring) hover:scale-115 hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring active:scale-90"
                    >
                      {shown}
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>

      <div aria-hidden="true" className="flex h-12 items-center gap-2.5 border-t px-3">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={preview?.emoji ?? "none"}
            initial={reduced ? false : { scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1, transition: spring.bouncy }}
            exit={{ scale: 0.5, opacity: 0, transition: { duration: duration.fast } }}
            className="text-2xl leading-none"
          >
            {preview ? (preview.tones ? applyTone(preview.emoji, tone) : preview.emoji) : "👆"}
          </motion.span>
        </AnimatePresence>
        <span className="truncate text-sm text-muted-foreground first-letter:uppercase">
          {preview ? preview.name : "Pick an emoji"}
        </span>
      </div>
    </div>
  );
}

type EmojiPickerPopoverProps = EmojiPickerProps & {
  /** The button that opens it. Defaults to a smiley icon button. */
  children?: React.ReactElement;
  /** Names the default button. Default "Add emoji". */
  label?: string;
  align?: "start" | "center" | "end";
  side?: "top" | "right" | "bottom" | "left";
  /** Close after picking. Default true. */
  closeOnSelect?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shown in place of the picker, such as a few favourites with a way on to it. */
  panel?: React.ReactNode;
  /** Runs as the panel closes, before focus goes back to the button; prevent it to keep focus elsewhere. */
  onCloseAutoFocus?: (event: Event) => void;
};

function SmileIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
    </svg>
  );
}

function EmojiPickerPopover({
  children,
  label = "Add emoji",
  align = "end",
  side = "bottom",
  closeOnSelect = true,
  open: openProp,
  onOpenChange,
  onCloseAutoFocus,
  panel,
  onSelect,
  ...props
}: EmojiPickerPopoverProps) {
  const [uncontrolled, setUncontrolled] = React.useState(false);
  const open = openProp ?? uncontrolled;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setUncontrolled(next);
    onOpenChange?.(next);
  };
  // Start loading the list on hover or focus, so it's ready by the time the panel opens.
  const warm = () => void loadGroups();

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild onPointerEnter={warm} onFocus={warm}>
        {children ?? (
          <button
            type="button"
            aria-label={label}
            title={label}
            className="group/emoji inline-grid size-8 place-items-center rounded-md text-muted-foreground outline-none transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent data-[state=open]:text-foreground"
          >
            <SmileIcon className="size-4 transition-transform duration-(--duration-base) ease-(--ease-spring) group-hover/emoji:scale-115 group-hover/emoji:-rotate-12" />
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent
        align={align}
        side={side}
        onCloseAutoFocus={onCloseAutoFocus}
        className="w-auto rounded-none border-0 bg-transparent p-0 shadow-none"
      >
        {panel ?? (
          <EmojiPicker
            {...props}
            className={cn("shadow-xl", props.className)}
            onSelect={(emoji, details) => {
              onSelect?.(emoji, details);
              if (closeOnSelect) setOpen(false);
            }}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}

export {
  applyTone,
  type Emoji,
  EmojiPicker,
  EmojiPickerPopover,
  type EmojiPickerPopoverProps,
  type EmojiPickerProps,
  insertText,
};
