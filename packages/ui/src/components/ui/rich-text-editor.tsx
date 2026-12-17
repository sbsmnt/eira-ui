"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { createPortal } from "react-dom";
import { EmojiPickerPopover } from "@/components/ui/emoji-picker";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A light rich text editor whose formatting toolbar floats over the selected text, or sits
 * above it, or both.
 *
 *   <RichTextEditor label="Post" placeholder="Write something…" onValueChange={setHtml} />
 *   <RichTextEditor label="Reply" toolbar="fixed" actions={["bold", "italic", "link"]} />
 *
 * Select text to bring up the toolbar: bold, italic, underline, strikethrough, heading, quote,
 * lists and links. It follows the selection as it changes, and buttons show what's applied
 * there. ⌘B, ⌘I and ⌘U work as usual, ⌘K adds a link, Alt+F10 moves into the toolbar
 * (arrow keys move along it, Escape goes back to the text), and pasting keeps the text but
 * drops outside formatting. It's built on the browser's own editing, so there's no editor
 * library to load; the value is HTML, passed to `onValueChange` as it changes. Content given
 * as `defaultValue` is set as HTML as-is, so sanitise anything that came from users.
 */

type RichTextAction =
  | "bold"
  | "italic"
  | "underline"
  | "strike"
  | "heading"
  | "quote"
  | "bulletList"
  | "numberedList"
  | "link"
  | "emoji";

type RichTextEditorProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  /** Names the text box for screen readers. */
  label: string;
  /** The starting content, as HTML. */
  defaultValue?: string;
  /** Called with the content as HTML whenever it changes. */
  onValueChange?: (html: string) => void;
  placeholder?: string;
  /** Where the toolbar goes: over the selection (the default), above the text, or both. */
  toolbar?: "floating" | "fixed" | "both";
  /** Which buttons to offer, in order. Defaults to all of them. */
  actions?: RichTextAction[];
  disabled?: boolean;
  /** Classes for the editable area, such as a minimum height. */
  contentClassName?: string;
};

const allActions: RichTextAction[] = [
  "bold",
  "italic",
  "underline",
  "strike",
  "heading",
  "quote",
  "bulletList",
  "numberedList",
  "link",
  "emoji",
];

const meta: Record<RichTextAction, { label: string; shortcut?: string; path: string }> = {
  bold: {
    label: "Bold",
    shortcut: "⌘B",
    path: "M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8",
  },
  italic: { label: "Italic", shortcut: "⌘I", path: "M19 4h-9M14 20H5M15 4 9 20" },
  underline: { label: "Underline", shortcut: "⌘U", path: "M6 4v6a6 6 0 0 0 12 0V4M4 20h16" },
  strike: {
    label: "Strikethrough",
    path: "M16 4H9a3 3 0 0 0-2.83 4M14 12a4 4 0 0 1 0 8H6M4 12h16",
  },
  heading: { label: "Heading", path: "M6 12h12M6 20V4M18 20V4" },
  quote: { label: "Quote", path: "M17 6H3M21 12H8M21 18H8M3 12v6" },
  bulletList: { label: "Bulleted list", path: "M3 12h.01M3 18h.01M3 6h.01M8 12h13M8 18h13M8 6h13" },
  numberedList: {
    label: "Numbered list",
    path: "M10 12h11M10 18h11M10 6h11M4 10h2M4 6h1v4M6 18H4c0-1 2-2 2-3s-1-1.5-2-1",
  },
  emoji: {
    label: "Emoji",
    path: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01",
  },
  link: {
    label: "Link",
    shortcut: "⌘K",
    path: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
  },
};

/** The browser's editing commands, where they exist (not in every test environment). */
function exec(command: string, value?: string) {
  if (typeof document.execCommand !== "function") return false;
  return document.execCommand(command, false, value);
}

function queryState(command: string) {
  if (typeof document.queryCommandState !== "function") return false;
  try {
    return document.queryCommandState(command);
  } catch {
    return false;
  }
}

/** Accepts web, mail and phone links; a bare domain gets https://. Anything else is refused. */
function safeUrl(input: string) {
  const text = input.trim();
  if (!text) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(withScheme);
    return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

type Active = Partial<Record<RichTextAction, boolean>>;

function RichTextEditor({
  label,
  defaultValue = "",
  onValueChange,
  placeholder,
  toolbar = "floating",
  actions = allActions,
  disabled = false,
  className,
  contentClassName,
  ...props
}: RichTextEditorProps) {
  const reduced = useReducedMotionConfig();
  const editor = React.useRef<HTMLDivElement>(null);
  const floating = React.useRef<HTMLDivElement>(null);
  const fixed = React.useRef<HTMLDivElement>(null);
  const saved = React.useRef<Range | null>(null);
  // While the emoji panel is open, focus is in it, but the toolbar it belongs to stays.
  const pickingEmoji = React.useRef(false);
  // One object for the life of the editor: React rewrites the content whenever this object
  // changes, which would throw away the selection and anything typed.
  const initial = React.useRef({ __html: defaultValue });
  const [empty, setEmpty] = React.useState(!defaultValue.replace(/<[^>]*>/g, "").trim());
  const [active, setActive] = React.useState<Active>({});
  const [anchor, setAnchor] = React.useState<{ x: number; y: number; below: boolean } | null>(null);
  const [linking, setLinking] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const showFloating = toolbar !== "fixed";
  const showFixed = toolbar !== "floating";

  const inEditor = React.useCallback((node: Node | null) => {
    return Boolean(node && editor.current?.contains(node));
  }, []);

  /** Reads what's applied at the selection, and where the floating toolbar should sit. */
  const refresh = React.useCallback(() => {
    const selection = document.getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    if (!range || !inEditor(range.commonAncestorContainer)) {
      // Keep the toolbar while focus is inside it, such as while typing a link.
      const focusInToolbar =
        floating.current?.contains(document.activeElement) ||
        fixed.current?.contains(document.activeElement);
      if (!focusInToolbar && !pickingEmoji.current) setAnchor(null);
      return;
    }
    saved.current = range.cloneRange();
    const element =
      range.startContainer instanceof Element
        ? range.startContainer
        : range.startContainer.parentElement;
    const block = element?.closest("h2, h3, blockquote, li, p, div");
    setActive({
      bold: queryState("bold"),
      italic: queryState("italic"),
      underline: queryState("underline"),
      strike: queryState("strikeThrough"),
      heading: Boolean(element?.closest("h2, h3")),
      quote: Boolean(element?.closest("blockquote")),
      bulletList: Boolean(block?.closest("ul")),
      numberedList: Boolean(block?.closest("ol")),
      link: Boolean(element?.closest("a")),
    });
    if (range.collapsed || !showFloating) {
      setAnchor(null);
      return;
    }
    const box = range.getBoundingClientRect();
    const below = box.top < 56;
    // Keep the whole toolbar on screen, not just its middle.
    const half = (floating.current?.offsetWidth ?? 320) / 2 + 12;
    setAnchor({
      x: Math.min(window.innerWidth - half, Math.max(half, box.left + box.width / 2)),
      y: below ? box.bottom + 8 : box.top - 8,
      below,
    });
  }, [inEditor, showFloating]);

  React.useEffect(() => {
    document.addEventListener("selectionchange", refresh);
    window.addEventListener("scroll", refresh, true);
    window.addEventListener("resize", refresh);
    return () => {
      document.removeEventListener("selectionchange", refresh);
      window.removeEventListener("scroll", refresh, true);
      window.removeEventListener("resize", refresh);
    };
  }, [refresh]);

  const changed = () => {
    const html = editor.current?.innerHTML ?? "";
    setEmpty(
      !(editor.current?.textContent ?? "").trim() && !editor.current?.querySelector("li, img"),
    );
    onValueChange?.(html);
  };

  /** Puts focus and the last selection back in the text, then runs a change. */
  const withSelection = (change: () => void) => {
    const element = editor.current;
    if (!element || disabled) return;
    element.focus();
    const selection = document.getSelection();
    if (saved.current && selection) {
      selection.removeAllRanges();
      selection.addRange(saved.current);
    }
    exec("defaultParagraphSeparator", "p");
    change();
    changed();
    refresh();
  };

  const toggleBlock = (tag: "h2" | "blockquote", on: boolean) =>
    withSelection(() => exec("formatBlock", on ? "p" : tag));

  const run = (action: RichTextAction) => {
    switch (action) {
      case "bold":
        return withSelection(() => exec("bold"));
      case "italic":
        return withSelection(() => exec("italic"));
      case "underline":
        return withSelection(() => exec("underline"));
      case "strike":
        return withSelection(() => exec("strikeThrough"));
      case "heading":
        return toggleBlock("h2", Boolean(active.heading));
      case "quote":
        return toggleBlock("blockquote", Boolean(active.quote));
      case "bulletList":
        return withSelection(() => exec("insertUnorderedList"));
      case "numberedList":
        return withSelection(() => exec("insertOrderedList"));
      case "link":
        if (active.link) return withSelection(() => exec("unlink"));
        setLinking(true);
        return;
      case "emoji":
        // The emoji button opens its panel; insertEmoji does the rest.
        return;
    }
  };

  const insertEmoji = (emoji: string) => {
    pickingEmoji.current = false;
    withSelection(() => exec("insertText", emoji));
  };

  const applyLink = (input: string) => {
    const url = safeUrl(input);
    setLinking(false);
    if (!url) return;
    withSelection(() => {
      const selection = document.getSelection();
      // With nothing selected, the address itself becomes the link's text.
      if (selection?.isCollapsed)
        exec(
          "insertHTML",
          `<a href="${url.replace(/"/g, "&quot;")}">${url.replace(/</g, "&lt;")}</a>`,
        );
      else exec("createLink", url);
    });
  };

  const focusToolbar = () => {
    const bar = (anchor && floating.current) || fixed.current || floating.current;
    bar?.querySelector<HTMLElement>("button, input")?.focus();
  };

  const bar = (place: "floating" | "fixed") => (
    <Toolbar
      ref={place === "floating" ? floating : fixed}
      place={place}
      label={`${label} formatting`}
      actions={actions}
      active={active}
      linking={linking}
      disabled={disabled}
      onRun={run}
      onLink={applyLink}
      onEmoji={insertEmoji}
      onEmojiOpenChange={(open) => {
        pickingEmoji.current = open;
      }}
      onCancelLink={() => {
        setLinking(false);
        editor.current?.focus();
      }}
      onEscape={() => withSelection(() => {})}
    />
  );

  return (
    <div
      data-slot="rich-text-editor"
      data-disabled={disabled || undefined}
      className={cn(
        "grid overflow-hidden rounded-lg border bg-surface text-sm shadow-xs transition-[border-color,box-shadow] duration-(--duration-fast)",
        "focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20",
        disabled && "opacity-60",
        className,
      )}
      {...props}
    >
      {showFixed && <div className="border-b px-1.5 py-1">{bar("fixed")}</div>}
      {/* biome-ignore lint/a11y/useSemanticElements: rich text needs a contenteditable, which a textarea can't hold */}
      <div
        ref={editor}
        role="textbox"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-multiline="true"
        aria-disabled={disabled || undefined}
        aria-keyshortcuts="Alt+F10"
        contentEditable={!disabled}
        suppressContentEditableWarning
        data-empty={empty || undefined}
        data-placeholder={placeholder}
        // The starting HTML is set once; after that the browser owns the content.
        // biome-ignore lint/security/noDangerouslySetInnerHtml: rich text is HTML, set once from defaultValue
        dangerouslySetInnerHTML={initial.current}
        onInput={changed}
        onPaste={(event) => {
          // Keep the words, not the styles of wherever they came from.
          event.preventDefault();
          exec("insertText", event.clipboardData.getData("text/plain"));
        }}
        onKeyDown={(event) => {
          const mod = event.metaKey || event.ctrlKey;
          if (event.altKey && event.key === "F10") {
            event.preventDefault();
            focusToolbar();
          } else if (mod && event.key.toLowerCase() === "k" && actions.includes("link")) {
            event.preventDefault();
            refresh();
            run("link");
          }
        }}
        className={cn(
          "relative min-h-32 px-3.5 py-3 leading-relaxed outline-none",
          "data-empty:before:pointer-events-none data-empty:before:absolute data-empty:before:text-muted-foreground data-empty:before:content-[attr(data-placeholder)]",
          "[&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2",
          "[&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground",
          "[&_h2]:mt-3 [&_h2]:mb-1 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:first:mt-0",
          "[&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-6",
          "[&_p]:my-1 [&_p]:first:mt-0",
          contentClassName,
        )}
      />
      {showFloating &&
        mounted &&
        createPortal(
          <AnimatePresence>
            {anchor && !disabled && (
              <motion.div
                key="toolbar"
                className="fixed top-0 left-0 z-50"
                initial={false}
                animate={{ x: anchor.x, y: anchor.y }}
                transition={reduced ? { duration: 0 } : spring.snappy}
              >
                {/* Centres the toolbar on the selection, above it or below. */}
                <div className={cn("-translate-x-1/2", anchor.below ? "" : "-translate-y-full")}>
                  <motion.div
                    initial={reduced ? false : { opacity: 0, scale: 0.9, y: anchor.below ? -4 : 4 }}
                    animate={{ opacity: 1, scale: 1, y: 0, transition: spring.snappy }}
                    exit={{
                      opacity: 0,
                      scale: 0.95,
                      transition: { duration: duration.fast, ease: ease.smooth },
                    }}
                    className={cn(
                      // Inverted, so it stands out from the text it floats over in either theme.
                      "rounded-lg bg-foreground p-1 text-background shadow-xl shadow-black/20",
                      anchor.below ? "origin-top" : "origin-bottom",
                    )}
                  >
                    {bar("floating")}
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}

type ToolbarProps = {
  ref: React.Ref<HTMLDivElement>;
  place: "floating" | "fixed";
  label: string;
  actions: RichTextAction[];
  active: Active;
  linking: boolean;
  disabled: boolean;
  onRun: (action: RichTextAction) => void;
  onLink: (url: string) => void;
  onEmoji: (emoji: string) => void;
  onEmojiOpenChange: (open: boolean) => void;
  onCancelLink: () => void;
  onEscape: () => void;
};

/** Where a new group starts: after the inline styles, and after the blocks. */
const groupStarts = new Set<RichTextAction>(["heading", "bulletList", "link"]);

function Toolbar({
  ref,
  place,
  label,
  actions,
  active,
  linking,
  disabled,
  onRun,
  onLink,
  onEmoji,
  onEmojiOpenChange,
  onCancelLink,
  onEscape,
}: ToolbarProps) {
  // Set when an emoji is picked, so focus stays in the text rather than going to the button.
  const picked = React.useRef(false);
  const reduced = useReducedMotionConfig();
  const inverted = place === "floating";
  const [url, setUrl] = React.useState("");
  React.useEffect(() => {
    if (linking) setUrl("");
  }, [linking]);

  // Arrow keys move along the toolbar; Escape goes back to the text.
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    // Keys pressed in the emoji panel reach here through React, though it's elsewhere on the page.
    if (!event.currentTarget.contains(event.target as Node)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      if (linking) onCancelLink();
      else onEscape();
      return;
    }
    if (linking || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
    );
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? buttons.length - 1
          : (index + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
    event.preventDefault();
    buttons[next]?.focus();
  };

  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label={label}
      aria-orientation="horizontal"
      data-slot={`rich-text-toolbar-${place}`}
      onKeyDown={onKeyDown}
      className="flex items-center"
    >
      <AnimatePresence initial={false} mode="popLayout">
        {linking ? (
          <motion.form
            key="link"
            initial={reduced ? false : { opacity: 0, width: 120 }}
            animate={{ opacity: 1, width: "auto", transition: spring.snappy }}
            exit={{ opacity: 0, transition: { duration: duration.fast } }}
            className="flex items-center gap-1"
            // Bare domains like example.com are welcome; safeUrl checks and completes them.
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              onLink(url);
            }}
          >
            <input
              // biome-ignore lint/a11y/noAutofocus: the link field opens to take an address
              autoFocus
              type="url"
              inputMode="url"
              aria-label="Link address"
              placeholder="Paste or type a link"
              value={url}
              onChange={(event) => setUrl(event.currentTarget.value)}
              className={cn(
                "h-8 w-56 rounded-md bg-transparent px-2 text-sm outline-none",
                inverted ? "placeholder:text-background/50" : "placeholder:text-muted-foreground",
              )}
            />
            <button
              type="submit"
              className={cn(
                "h-7 rounded-md px-2.5 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                inverted ? "bg-background text-foreground" : "bg-primary text-primary-foreground",
              )}
            >
              Add
            </button>
          </motion.form>
        ) : (
          <motion.div
            key="buttons"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: duration.fast } }}
            exit={{ opacity: 0, transition: { duration: duration.fast } }}
            className="flex items-center gap-0.5"
          >
            {actions.map((action, index) => {
              const pressed = Boolean(active[action]);
              const info = meta[action];
              return (
                <React.Fragment key={action}>
                  {index > 0 && groupStarts.has(action) && (
                    <span
                      aria-hidden="true"
                      className={cn("mx-1 h-5 w-px", inverted ? "bg-background/20" : "bg-border")}
                    />
                  )}
                  {action === "emoji" ? (
                    <EmojiPickerPopover
                      align="start"
                      onOpenChange={(open) => {
                        if (open) picked.current = false;
                        onEmojiOpenChange(open);
                      }}
                      onSelect={(emoji) => {
                        picked.current = true;
                        onEmoji(emoji);
                      }}
                      onCloseAutoFocus={(event) => {
                        if (picked.current) event.preventDefault();
                      }}
                    >
                      <button
                        type="button"
                        tabIndex={index === 0 ? 0 : -1}
                        aria-label={info.label}
                        aria-keyshortcuts={info.shortcut?.replace("⌘", "Meta+")}
                        title={info.shortcut ? `${info.label} (${info.shortcut})` : info.label}
                        disabled={disabled}
                        data-action={action}
                        // Keep the text selected while the button is pressed.
                        onMouseDown={(event) => event.preventDefault()}
                        className={cn(
                          "relative grid size-8 place-items-center rounded-md outline-none",
                          "transition-colors duration-(--duration-fast) focus-visible:ring-2 focus-visible:ring-ring",
                          inverted
                            ? "text-background/65 hover:bg-background/12 hover:text-background"
                            : "text-muted-foreground hover:bg-accent hover:text-foreground",
                          pressed && (inverted ? "text-background" : "text-primary"),
                        )}
                      >
                        {pressed && (
                          <motion.span
                            aria-hidden="true"
                            className={cn(
                              "absolute inset-0 rounded-md",
                              inverted ? "bg-background/20" : "bg-primary/12",
                            )}
                            initial={reduced ? false : { opacity: 0, scale: 0.7 }}
                            animate={{ opacity: 1, scale: 1, transition: spring.bouncy }}
                          />
                        )}
                        <motion.svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="relative size-4"
                          initial={false}
                          animate={{ scale: pressed && !reduced ? [1, 1.25, 1] : 1 }}
                          transition={{ duration: duration.base, ease: ease.emphasized }}
                        >
                          <path d={info.path} />
                        </motion.svg>
                      </button>
                    </EmojiPickerPopover>
                  ) : (
                    <button
                      type="button"
                      tabIndex={index === 0 ? 0 : -1}
                      aria-pressed={pressed}
                      aria-label={info.label}
                      aria-keyshortcuts={info.shortcut?.replace("⌘", "Meta+")}
                      title={info.shortcut ? `${info.label} (${info.shortcut})` : info.label}
                      disabled={disabled}
                      data-action={action}
                      // Keep the text selected while the button is pressed.
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => onRun(action)}
                      className={cn(
                        "relative grid size-8 place-items-center rounded-md outline-none",
                        "transition-colors duration-(--duration-fast) focus-visible:ring-2 focus-visible:ring-ring",
                        inverted
                          ? "text-background/65 hover:bg-background/12 hover:text-background"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground",
                        pressed && (inverted ? "text-background" : "text-primary"),
                      )}
                    >
                      {pressed && (
                        <motion.span
                          aria-hidden="true"
                          className={cn(
                            "absolute inset-0 rounded-md",
                            inverted ? "bg-background/20" : "bg-primary/12",
                          )}
                          initial={reduced ? false : { opacity: 0, scale: 0.7 }}
                          animate={{ opacity: 1, scale: 1, transition: spring.bouncy }}
                        />
                      )}
                      <motion.svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="relative size-4"
                        initial={false}
                        animate={{ scale: pressed && !reduced ? [1, 1.25, 1] : 1 }}
                        transition={{ duration: duration.base, ease: ease.emphasized }}
                      >
                        <path d={info.path} />
                      </motion.svg>
                    </button>
                  )}
                </React.Fragment>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export { type RichTextAction, RichTextEditor, type RichTextEditorProps };
