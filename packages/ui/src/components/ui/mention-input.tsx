"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { useFieldControlProps, useShakeOnInvalid } from "@/components/ui/field";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A text field that suggests people or tags after @ or #, and highlights them once chosen.
 *
 *   <MentionInput
 *     value={text}
 *     onValueChange={(text, mentions) => setText(text)}
 *     sources={{ "@": people, "#": topics }}
 *     placeholder="Write a comment…"
 *   />
 *
 * Type a trigger (any key of `sources`) and a few letters to see matches under the caret.
 * The arrow keys pick one, Enter or Tab inserts it, Escape dismisses the list. Chosen
 * mentions are tinted in the text, which stays plain: `onValueChange` gets the text and the
 * mentions found in it. It grows with its text, and joins a Field like any other control.
 */

type MentionItem = {
  id: string;
  label: string;
  /** A second line in the list, such as a role or an email. */
  description?: string;
  /** An image URL; without one, the list shows initials. */
  avatar?: string;
};

type Mention = { trigger: string; item: MentionItem; index: number };

type MentionInputProps = Omit<
  React.ComponentProps<"textarea">,
  "value" | "defaultValue" | "onChange"
> & {
  value: string;
  onValueChange: (value: string, mentions: Mention[]) => void;
  /** The items to suggest after each trigger, such as `{ "@": people, "#": tags }`. */
  sources: Record<string, MentionItem[]>;
  /** How many suggestions to show at most. Default 6. */
  limit?: number;
};

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Every known mention in the text, longest labels first so "Ana Silva" beats "Ana". */
function findMentions(value: string, sources: Record<string, MentionItem[]>): Mention[] {
  const all = Object.entries(sources).flatMap(([trigger, items]) =>
    items.map((item) => ({ trigger, item, text: `${trigger}${item.label}` })),
  );
  if (!all.length) return [];
  all.sort((a, b) => b.text.length - a.text.length);
  const pattern = new RegExp(
    `(?<=^|\\s|[(\\[{"'])(${all.map((each) => escapeRegExp(each.text)).join("|")})(?![\\p{L}\\p{N}_])`,
    "gu",
  );
  const found: Mention[] = [];
  for (const match of value.matchAll(pattern)) {
    const hit = all.find((each) => each.text === match[1]);
    if (hit) found.push({ trigger: hit.trigger, item: hit.item, index: match.index ?? 0 });
  }
  return found;
}

/** Where the caret sits inside the textarea, in pixels from its padding box. */
function caretPoint(textarea: HTMLTextAreaElement, index: number) {
  const mirror = document.createElement("div");
  const style = getComputedStyle(textarea);
  for (const property of [
    "boxSizing",
    "width",
    "paddingTop",
    "paddingRight",
    "paddingBottom",
    "paddingLeft",
    "borderTopWidth",
    "borderRightWidth",
    "borderBottomWidth",
    "borderLeftWidth",
    "fontFamily",
    "fontSize",
    "fontWeight",
    "fontStyle",
    "letterSpacing",
    "lineHeight",
    "textTransform",
    "wordSpacing",
    "tabSize",
  ] as const) {
    mirror.style[property] = style[property];
  }
  Object.assign(mirror.style, {
    position: "absolute",
    visibility: "hidden",
    top: "0",
    left: "-9999px",
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
  });
  mirror.textContent = textarea.value.slice(0, index);
  const marker = document.createElement("span");
  marker.textContent = "​";
  mirror.append(marker);
  document.body.append(mirror);
  const point = {
    top: marker.offsetTop - textarea.scrollTop,
    left: marker.offsetLeft,
    height: Number.parseFloat(style.lineHeight) || marker.offsetHeight,
  };
  mirror.remove();
  return point;
}

function initials(label: string) {
  return label
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** Shared by the textarea and the highlight layer behind it, so their text lines up exactly. */
const textBox =
  "col-start-1 row-start-1 w-full px-3 py-2 text-sm leading-6 whitespace-pre-wrap break-words";

function showWhole(list: HTMLElement | null) {
  list?.scrollIntoView?.({ block: "nearest" });
}

function MentionInput({
  value,
  onValueChange,
  sources,
  limit = 6,
  className,
  rows = 2,
  onKeyDown,
  onBlur,
  ref,
  ...props
}: MentionInputProps) {
  const controlProps = useFieldControlProps(props);
  const invalid = controlProps["aria-invalid"] === true || controlProps["aria-invalid"] === "true";
  const shake = useShakeOnInvalid<HTMLDivElement>(invalid);
  const reduced = useReducedMotionConfig();
  const textarea = React.useRef<HTMLTextAreaElement>(null);
  const layer = React.useRef<HTMLDivElement>(null);
  const caretAfter = React.useRef<number | null>(null);
  const listId = React.useId();
  const [query, setQuery] = React.useState<{
    trigger: string;
    text: string;
    start: number;
  } | null>(null);
  const [dismissed, setDismissed] = React.useState<number | null>(null);
  const [active, setActive] = React.useState(0);
  const [place, setPlace] = React.useState({ top: 0, left: 0 });

  const matches = React.useMemo(() => {
    if (!query) return [];
    const needle = query.text.toLowerCase();
    const items = sources[query.trigger] ?? [];
    const hits = items.filter(
      (item) =>
        item.label.toLowerCase().includes(needle) ||
        item.description?.toLowerCase().includes(needle),
    );
    // Names that start with what's typed come first.
    hits.sort(
      (a, b) =>
        Number(!a.label.toLowerCase().startsWith(needle)) -
        Number(!b.label.toLowerCase().startsWith(needle)),
    );
    return hits.slice(0, limit);
  }, [query, sources, limit]);

  const open = query !== null && dismissed !== query.start && matches.length > 0;
  const mentions = React.useMemo(() => findMentions(value, sources), [value, sources]);

  const triggers = Object.keys(sources).map(escapeRegExp).join("");

  /** Looks behind the caret for a trigger and the letters typed after it. */
  const readQuery = (element: HTMLTextAreaElement) => {
    if (!triggers || element.selectionStart !== element.selectionEnd) return setQuery(null);
    const before = element.value.slice(0, element.selectionStart);
    const match = before.match(
      new RegExp(`(?:^|\\s|[(\\["'])([${triggers}])([^\\s${triggers}]{0,40})$`, "u"),
    );
    if (!match) return setQuery(null);
    const start = before.length - (match[2]?.length ?? 0) - 1;
    setQuery((previous) =>
      previous?.start === start && previous.text === match[2]
        ? previous
        : { trigger: match[1] ?? "", text: match[2] ?? "", start },
    );
    setActive(0);
    const caret = caretPoint(element, start);
    const box = element.getBoundingClientRect();
    const menu = 256;
    setPlace({
      top: caret.top + caret.height + 4,
      left: Math.max(0, Math.min(caret.left, box.width - menu)),
    });
  };

  const choose = (item: MentionItem) => {
    const element = textarea.current;
    if (!element || !query) return;
    const end = element.selectionStart;
    const inserted = `${query.trigger}${item.label} `;
    const next = value.slice(0, query.start) + inserted + value.slice(end);
    caretAfter.current = query.start + inserted.length;
    setQuery(null);
    onValueChange(next, findMentions(next, sources));
  };

  // Put the caret after an inserted mention, and keep the layer in step with the text.
  React.useLayoutEffect(() => {
    const element = textarea.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
    if (caretAfter.current !== null) {
      element.setSelectionRange(caretAfter.current, caretAfter.current);
      caretAfter.current = null;
    }
    if (layer.current) layer.current.scrollTop = element.scrollTop;
  });

  // The highlight layer: the same text, with each mention tinted.
  const pieces: React.ReactNode[] = [];
  let cursor = 0;
  for (const mention of mentions) {
    const text = `${mention.trigger}${mention.item.label}`;
    if (mention.index > cursor) pieces.push(value.slice(cursor, mention.index));
    pieces.push(
      <mark
        key={mention.index}
        data-slot="mention"
        className="rounded-sm bg-primary/15 text-primary shadow-[0_0_0_2px_color-mix(in_oklab,var(--primary)_15%,transparent)]"
      >
        {text}
      </mark>,
    );
    cursor = mention.index + text.length;
  }
  pieces.push(value.slice(cursor));

  return (
    <div
      ref={shake}
      data-slot="mention-input"
      className={cn(
        "relative grid w-full min-w-0 rounded-md border border-input bg-surface text-surface-foreground shadow-xs",
        "transition-[border-color,box-shadow] duration-(--duration-fast) ease-(--ease-smooth)",
        "hover:border-ring/60 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/25",
        invalid && "border-destructive hover:border-destructive focus-within:ring-destructive/20",
        props.disabled && "cursor-not-allowed bg-muted opacity-60 shadow-none",
        className,
      )}
    >
      <div ref={layer} aria-hidden="true" className={cn(textBox, "overflow-hidden")}>
        {pieces}
        {/* Keeps a trailing new line from collapsing, so the layer stays as tall as the text. */}
        {"​"}
      </div>
      <textarea
        {...controlProps}
        ref={(element) => {
          textarea.current = element;
          if (typeof ref === "function") ref(element);
          else if (ref) ref.current = element;
        }}
        rows={rows}
        value={value}
        aria-autocomplete="list"
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onChange={(event) => {
          onValueChange(event.target.value, findMentions(event.target.value, sources));
          readQuery(event.target);
        }}
        onSelect={(event) => readQuery(event.currentTarget)}
        onScroll={(event) => {
          if (layer.current) layer.current.scrollTop = event.currentTarget.scrollTop;
        }}
        onKeyDown={(event) => {
          if (open) {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              setActive((index) => (index + step + matches.length) % matches.length);
              return;
            }
            if (event.key === "Enter" || event.key === "Tab") {
              const item = matches[active];
              if (item) {
                event.preventDefault();
                choose(item);
                return;
              }
            }
            if (event.key === "Escape") {
              event.preventDefault();
              setDismissed(query?.start ?? null);
              return;
            }
          }
          onKeyDown?.(event);
        }}
        onBlur={(event) => {
          setQuery(null);
          onBlur?.(event);
        }}
        className={cn(
          textBox,
          "relative resize-none overflow-hidden bg-transparent text-transparent caret-foreground outline-none",
          "placeholder:text-muted-foreground selection:bg-primary/25 selection:text-transparent",
          "disabled:cursor-not-allowed",
        )}
      />
      <AnimatePresence>
        {open && (
          <motion.div
            key={`${query?.trigger}${query?.start}`}
            // Brings the list into view when the field is at the end of something that scrolls.
            ref={showWhole}
            id={listId}
            role="listbox"
            aria-label={query?.trigger === "#" ? "Tags" : "Suggestions"}
            data-slot="mention-list"
            initial={{ opacity: 0, y: reduced ? 0 : -4, scale: reduced ? 1 : 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: duration.instant } }}
            transition={{ duration: duration.fast, ease: ease.smooth }}
            style={{ top: place.top, left: place.left, transformOrigin: "top left" }}
            className="absolute z-50 grid w-64 gap-0.5 rounded-lg border bg-surface p-1 text-surface-foreground shadow-lg"
          >
            {matches.map((item, index) => (
              // biome-ignore lint/a11y/useKeyWithClickEvents: the field keeps focus and picks options with its own keys
              <div
                key={item.id}
                tabIndex={-1}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                onPointerDown={(event) => event.preventDefault()}
                onPointerMove={() => setActive(index)}
                onClick={() => choose(item)}
                className={cn(
                  "relative flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm",
                  index === active && "text-accent-foreground",
                )}
              >
                {index === active && (
                  <motion.span
                    layoutId={`${listId}-active`}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-accent"
                    transition={
                      reduced ? { duration: 0 } : { type: "spring", stiffness: 600, damping: 40 }
                    }
                  />
                )}
                <span
                  aria-hidden="true"
                  className="relative flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-[0.6875rem] font-medium text-muted-foreground"
                >
                  {item.avatar ? (
                    // biome-ignore lint/performance/noImgElement: a small avatar in a plain component
                    <img src={item.avatar} alt="" className="size-full object-cover" />
                  ) : query?.trigger === "@" ? (
                    initials(item.label)
                  ) : (
                    query?.trigger
                  )}
                </span>
                <span className="relative grid min-w-0">
                  <span className="truncate font-medium">{item.label}</span>
                  {item.description && (
                    <span className="truncate text-xs text-muted-foreground">
                      {item.description}
                    </span>
                  )}
                </span>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <span role="status" aria-live="polite" className="sr-only">
        {open
          ? `${matches.length} ${matches.length === 1 ? "suggestion" : "suggestions"}. Use the arrow keys to choose, Enter to insert.`
          : ""}
      </span>
    </div>
  );
}

export type { Mention, MentionInputProps, MentionItem };
export { findMentions, MentionInput };
