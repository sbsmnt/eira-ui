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
 * drops outside formatting.
 *
 * Markdown turns into formatting as it's typed: `# ` to `### ` for headings, `> ` for a quote,
 * `- ` and `1. ` for lists, ``` and Enter for a block of code, `---` and Enter for a line, and
 * **bold**, *italic*, ~~strikethrough~~, `code` and [links](https://example.com) in the text.
 * ⌘Z or Backspace right after gives back what was typed. Pasted Markdown is formatted too;
 * ⇧⌘V pastes it as it is. Only what's in `actions` is turned into formatting, and
 * `markdown={false}` turns all of it off. For content that's stored as Markdown, start with
 * `defaultValue={markdownToHtml(text)}`.
 *
 * It's built on the browser's own editing, so there's no editor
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
  /** Turn Markdown into formatting as it's typed or pasted. Default true. */
  markdown?: boolean;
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

/* -------------------------------------------------------------------------------------------- */
/* Markdown                                                                                     */
/* -------------------------------------------------------------------------------------------- */

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"]/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char] ?? char,
  );

/** A link's address, unless it's one that only makes sense inside some other site. */
const linkUrl = (text: string) =>
  /^[a-z][a-z0-9+.-]*:/i.test(text) || /^[^/#.]+\./.test(text) ? safeUrl(text) : null;

type InlineMatch = {
  /** Where the match starts, and where the words inside the marks start and end. */
  start: number;
  from: number;
  to: number;
  open: string;
  close: string;
};

/** What each pair of marks becomes, once the last one is typed. */
const inlineRules: { action: RichTextAction; tag: string; marks: number; pattern: RegExp }[] = [
  {
    action: "bold",
    tag: "strong",
    marks: 2,
    pattern: /\*\*(?=\S)((?:(?!\*\*)[^\n])+)(?<=\S)\*\*$/,
  },
  {
    action: "bold",
    tag: "strong",
    marks: 2,
    pattern: /(?<![\w_])__(?=\S)((?:(?!__)[^\n])+)(?<=\S)__$/,
  },
  { action: "strike", tag: "s", marks: 2, pattern: /~~(?=\S)((?:(?!~~)[^\n])+)(?<=\S)~~$/ },
  { action: "italic", tag: "em", marks: 1, pattern: /(?<![\w*])\*(?=\S)([^*\n]+)(?<=\S)\*$/ },
  { action: "italic", tag: "em", marks: 1, pattern: /(?<![\w_])_(?=\S)([^_\n]+)(?<=\S)_$/ },
];

/** Finds Markdown that has just been finished, at the end of `text`. */
function matchInline(text: string, actions: RichTextAction[]): InlineMatch | null {
  const link = actions.includes("link") && /(?<!!)\[([^\]\n]+)\]\(([^()\s]+)\)$/.exec(text);
  const url = link && linkUrl(link[2] ?? "");
  if (link && url) {
    const from = link.index + 1;
    const to = from + (link[1] ?? "").length;
    return { start: link.index, from, to, open: `<a href="${escapeHtml(url)}">`, close: "</a>" };
  }
  for (const { action, tag, marks, pattern } of inlineRules) {
    const match = actions.includes(action) && pattern.exec(text);
    if (!match) continue;
    return {
      start: match.index,
      from: match.index + marks,
      to: text.length - marks,
      open: `<${tag}>`,
      close: `</${tag}>`,
    };
  }
  return null;
}

/** Code waits for the next character, so that what's typed after it isn't code as well. */
const typedCode = /(?<!`)`(?=\S)([^`\n]+)(?<=\S)`([^`]?)$/;

const inlineMarkdown =
  /\\([!-/:-@[-`{-~])|`([^`\n]+)`|(?<!!)\[([^\]\n]+)\]\(([^()\s]+)\)|\*\*(?=\S)(.+?)(?<=\S)\*\*|(?<![\w_])__(?=\S)(.+?)(?<=\S)__(?!\w)|~~(?=\S)(.+?)(?<=\S)~~|(?<![\w*])\*(?=[^\s*])(.+?)(?<=[^\s*])\*(?![\w*])|(?<![\w_])_(?=[^\s_])(.+?)(?<=[^\s_])_(?![\w_])/g;

function inlineToHtml(text: string, actions: RichTextAction[]): string {
  let html = "";
  let last = 0;
  for (const match of text.matchAll(inlineMarkdown)) {
    const [whole, escaped, code, words, address, stars, lines, struck, star, line] = match;
    const wrap = (action: RichTextAction, tag: string, inner: string) =>
      actions.includes(action) ? `<${tag}>${inlineToHtml(inner, actions)}</${tag}>` : null;
    const bold = stars ?? lines;
    const italic = star ?? line;
    const url = address && actions.includes("link") ? linkUrl(address) : null;
    const formatted =
      escaped !== undefined
        ? escapeHtml(escaped)
        : code !== undefined
          ? `<code>${escapeHtml(code)}</code>`
          : words !== undefined
            ? url && `<a href="${escapeHtml(url)}">${inlineToHtml(words, actions)}</a>`
            : bold !== undefined
              ? wrap("bold", "strong", bold)
              : struck !== undefined
                ? wrap("strike", "s", struck)
                : wrap("italic", "em", italic ?? "");
    html += escapeHtml(text.slice(last, match.index)) + (formatted ?? escapeHtml(whole));
    last = match.index + whole.length;
  }
  return html + escapeHtml(text.slice(last));
}

const HEADING = /^(#{1,3})\s+(.+?)(?:\s+#+)?\s*$/;
const FENCE = /^\s*(`{3,}|~{3,})[^`]*$/;
const RULE = /^\s*([-*_])(?:\s*\1){2,}\s*$/;
const QUOTE = /^\s*>\s?(.*)$/;
const ITEM = /^(\s*)(?:([-*+])|\d{1,9}[.)])\s+(.*)$/;

/**
 * Markdown as HTML for the editor. Any HTML in it is kept as text, and links that aren't for
 * the web, mail or a phone are left alone, so it's safe with what people wrote. `actions`
 * leaves out formatting the editor doesn't offer.
 */
function markdownToHtml(markdown: string, actions: RichTextAction[] = allActions): string {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const inline = (text: string) => inlineToHtml(text, actions);

  const itemAt = (index: number) => {
    const line = lines[index] ?? "";
    const match = RULE.test(line) ? null : ITEM.exec(line);
    if (!match) return null;
    const tag = match[2] ? "ul" : "ol";
    if (!actions.includes(tag === "ul" ? "bulletList" : "numberedList")) return null;
    return { indent: (match[1] ?? "").replace(/\t/g, "    ").length, tag, text: match[3] ?? "" };
  };

  let at = 0;
  const list = (indent: number, tag: string): string => {
    let items = "";
    for (let item = itemAt(at); item; item = itemAt(at)) {
      if (item.indent < indent || (item.indent < indent + 2 && item.tag !== tag)) break;
      at++;
      const inner = itemAt(at);
      const nested = inner && inner.indent >= item.indent + 2 ? list(inner.indent, inner.tag) : "";
      items += `<li>${inline(item.text)}${nested}</li>`;
      // A blank line between two items doesn't end the list.
      if (!lines[at]?.trim() && itemAt(at + 1)?.tag === tag) at++;
    }
    return `<${tag}>${items}</${tag}>`;
  };

  /** Whether a line starts something other than a paragraph. */
  const starts = (index: number) => {
    const line = lines[index] ?? "";
    return (
      FENCE.test(line) ||
      RULE.test(line) ||
      (HEADING.test(line) && actions.includes("heading")) ||
      (QUOTE.test(line) && actions.includes("quote")) ||
      itemAt(index) !== null
    );
  };

  let html = "";
  while (at < lines.length) {
    const line = lines[at] ?? "";
    const fence = FENCE.exec(line)?.[1];
    const heading = actions.includes("heading") && HEADING.exec(line);
    const item = itemAt(at);
    if (!line.trim()) at++;
    else if (fence) {
      const code: string[] = [];
      for (at++; at < lines.length && !lines[at]?.trim().startsWith(fence); at++)
        code.push(lines[at] ?? "");
      at++;
      html += `<pre>${escapeHtml(code.join("\n")) || "<br>"}</pre>`;
    } else if (RULE.test(line)) {
      html += "<hr>";
      at++;
    } else if (heading) {
      const tag = `h${heading[1]?.length}`;
      html += `<${tag}>${inline(heading[2] ?? "")}</${tag}>`;
      at++;
    } else if (QUOTE.test(line) && actions.includes("quote")) {
      const quoted: string[] = [];
      for (let match = QUOTE.exec(line); match; match = QUOTE.exec(lines[++at] ?? ""))
        quoted.push(inline(match[1] ?? ""));
      html += `<blockquote>${quoted.join("<br>")}</blockquote>`;
    } else if (item) html += list(item.indent, item.tag);
    else {
      const words: string[] = [];
      do words.push(inline((lines[at++] ?? "").trim()));
      while (at < lines.length && lines[at]?.trim() && !starts(at));
      html += `<p>${words.join("<br>")}</p>`;
    }
  }
  return html;
}

const blocks = "h1, h2, h3, blockquote, pre, li, p, div";

/** The text of a block up to the caret, and a way back from a place in it to the page. */
function textBefore(block: Element, caret: Range) {
  const parts: { node: Text; start: number; length: number }[] = [];
  let text = "";
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node instanceof HTMLBRElement) text += "\n";
    if (!(node instanceof Text)) continue;
    const last = node === caret.startContainer;
    const words = last ? node.data.slice(0, caret.startOffset) : node.data;
    parts.push({ node, start: text.length, length: words.length });
    // Marks inside code are only characters.
    text += node.parentElement?.closest("code") ? "\uFFFC".repeat(words.length) : words;
    if (last) break;
  }
  const range = (from: number, to: number) => {
    const first = parts.find(({ start, length }) => from < start + length);
    const end = parts.find(({ start, length }) => to <= start + length);
    if (!first || !end) return null;
    const found = document.createRange();
    found.setStart(first.node, from - first.start);
    found.setEnd(end.node, to - end.start);
    return found;
  };
  return { text, range };
}

const htmlOf = (range: Range) => {
  const box = document.createElement("div");
  box.append(range.cloneContents());
  return box.innerHTML;
};

type Active = Partial<Record<RichTextAction, boolean>>;

function RichTextEditor({
  label,
  defaultValue = "",
  onValueChange,
  placeholder,
  toolbar = "floating",
  actions = allActions,
  markdown = true,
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
  /** Set while Markdown is being replaced, as that sends input events of its own. */
  const replacing = React.useRef(false);
  /** How many steps take back the formatting that was just made. 0 once anything else happens. */
  const undoable = React.useRef(0);
  const pastePlain = React.useRef(false);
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
    const block = element?.closest(blocks);
    setActive({
      bold: queryState("bold"),
      italic: queryState("italic"),
      underline: queryState("underline"),
      strike: queryState("strikeThrough"),
      heading: Boolean(element?.closest("h1, h2, h3")),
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
      !(editor.current?.textContent ?? "").trim() &&
        !editor.current?.querySelector("li, img, hr, pre, blockquote, h1, h2, h3"),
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

  const toggleList = (command: string, on: boolean) =>
    withSelection(() => {
      // Left in its paragraph, as browsers do, a list isn't valid HTML.
      if (!on && !active.bulletList && !active.numberedList) exec("formatBlock", "div");
      exec(command);
    });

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
        return toggleList("insertUnorderedList", Boolean(active.bulletList));
      case "numberedList":
        return toggleList("insertOrderedList", Boolean(active.numberedList));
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

  /* ---------- Markdown ---------- */

  /** The caret and the block it's in, or null with text selected or outside the editor. */
  const caretBlock = () => {
    const selection = document.getSelection();
    if (!selection?.rangeCount || !selection.isCollapsed) return null;
    const caret = selection.getRangeAt(0);
    const node = caret.startContainer;
    if (!inEditor(node) || !editor.current) return null;
    const element = node instanceof Element ? node : node.parentElement;
    const closest = element?.closest<HTMLElement>(blocks);
    // The first line can be loose text, with no block of its own yet.
    const block = closest && inEditor(closest) ? closest : editor.current;
    const tag = block === editor.current ? "DIV" : block.tagName;
    return { caret, block, tag, inCode: Boolean(element?.closest("code, pre")) };
  };

  /** Runs editing commands in place of some text, as one thing to undo. */
  const replace = (range: Range, commands: [command: string, value?: string][]) => {
    const selection = document.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    replacing.current = true;
    exec("defaultParagraphSeparator", "p");
    for (const [command, value] of commands) exec(command, value);
    replacing.current = false;
    undoable.current = commands.length;
  };

  /** Puts back what was typed, if formatting was the last thing that happened. */
  const takeBack = () => {
    const steps = undoable.current;
    if (!steps) return false;
    replacing.current = true;
    for (let step = 0; step < steps; step++) exec("undo");
    replacing.current = false;
    undoable.current = 0;
    changed();
    return true;
  };

  /** `# `, `> `, `- ` and `1. ` at the start of a line. */
  const formatLine = (place: NonNullable<ReturnType<typeof caretBlock>>) => {
    const { caret, block, tag } = place;
    const { text, range } = textBefore(block, caret);
    const mark = /^(#{1,3}|>|[-*+]|1[.)])\s$/.exec(text)?.[1];
    const marked = mark && range(0, text.length);
    if (!mark || !marked) return false;
    const isHeading = mark.startsWith("#");
    if (!["P", "DIV"].includes(tag) && !(isHeading && /^H\d$/.test(tag))) return false;
    const [action, command, value]: [RichTextAction, string, string?] = isHeading
      ? ["heading", "formatBlock", `h${mark.length}`]
      : mark === ">"
        ? ["quote", "formatBlock", "blockquote"]
        : mark.startsWith("1")
          ? ["numberedList", "insertOrderedList"]
          : ["bulletList", "insertUnorderedList"];
    if (!actions.includes(action)) return false;
    // A list goes in a div, as it isn't valid HTML inside a paragraph.
    const list: [string, string][] = command === "formatBlock" ? [] : [["formatBlock", "div"]];
    replace(marked, [["delete"], ...list, [command, value]]);
    return true;
  };

  /** Code between backticks, once the character after it is typed. */
  const formatCode = (place: NonNullable<ReturnType<typeof caretBlock>>, atEnd = false) => {
    const { text, range } = textBefore(place.block, place.caret);
    const match = typedCode.exec(text);
    const all = match && range(match.index, text.length);
    if (!match || !all || (!match[2] && !atEnd)) return false;
    // With nothing after it, the browser would carry its look on to the next line.
    const next = match[2]?.trim() ? escapeHtml(match[2]) : "&nbsp;";
    const words = range(match.index + 1, match.index + 1 + (match[1] ?? "").length);
    if (!words) return false;
    replace(all, [["insertHTML", `<code>${escapeHtml(words.toString())}</code>${next}`]]);
    return true;
  };

  /** **Bold**, *italic*, ~~strikethrough~~ and [links](…), once the last mark is typed. */
  const formatWords = (place: NonNullable<ReturnType<typeof caretBlock>>) => {
    const { text, range } = textBefore(place.block, place.caret);
    const match = matchInline(text, actions);
    const all = match && range(match.start, text.length);
    const words = match && range(match.from, match.to);
    if (!match || !all || !words) return false;
    replace(all, [["insertHTML", `${match.open}${htmlOf(words)}${match.close}`]]);
    // What's typed next is plain again.
    for (const command of ["bold", "italic", "strikeThrough"])
      if (queryState(command)) exec(command);
    return true;
  };

  const onInput = (event: React.FormEvent<HTMLDivElement>) => {
    if (replacing.current) return;
    undoable.current = 0;
    const { inputType, data, isComposing } = event.nativeEvent as InputEvent;
    if (markdown && inputType === "insertText" && data && !isComposing) {
      const place = caretBlock();
      if (place && !place.inCode)
        void ((/\s/.test(data) && formatLine(place)) || formatCode(place) || formatWords(place));
    }
    changed();
  };

  /** Enter after ``` or ---, in code, and on an empty line of a quote. True if it's handled. */
  const onEnter = () => {
    const place = caretBlock();
    if (!place) return false;
    const { caret, block, tag } = place;
    if (tag === "PRE") {
      const after = caret.cloneRange();
      after.selectNodeContents(block);
      after.setStart(caret.startContainer, caret.startOffset);
      const { text } = textBefore(block, caret);
      const atEnd = !after.toString().trim();
      // A second empty line at the end leaves the code.
      if (atEnd && (text.endsWith("\n") || !text)) {
        if (text) exec("delete");
        // The browser would put a new paragraph inside the code.
        const next = document.createElement("p");
        next.append(document.createElement("br"));
        block.after(next);
        document.getSelection()?.collapse(next, 0);
        changed();
      } else exec("insertLineBreak");
      return true;
    }
    if (tag === "BLOCKQUOTE" && !block.textContent?.trim()) {
      exec("formatBlock", "p");
      return true;
    }
    if (!markdown || place.inCode) return false;
    const { text, range } = textBefore(block, caret);
    const line = ["P", "DIV"].includes(tag) ? range(0, text.length) : null;
    if (line && /^```[\w+#.-]*$/.test(text)) {
      replace(line, [["delete"], ["formatBlock", "pre"]]);
      return true;
    }
    if (line && /^(-{3}|\*{3}|_{3})$/.test(text)) {
      replace(line, [["delete"], ["insertHTML", "<hr><p><br></p>"]]);
      return true;
    }
    // The line ends with code, so there's no next character to wait for.
    formatCode(place, true);
    return false;
  };

  /** Backspace at the start of a heading, quote or code makes it a paragraph. */
  const onBackspace = () => {
    if (takeBack()) return true;
    const place = caretBlock();
    if (!place || !["H1", "H2", "H3", "BLOCKQUOTE", "PRE"].includes(place.tag)) return false;
    const before = document.createRange();
    before.selectNodeContents(place.block);
    before.setEnd(place.caret.startContainer, place.caret.startOffset);
    if (before.toString() || before.cloneContents().querySelector("br")) return false;
    exec("formatBlock", "p");
    return true;
  };

  const onPaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    // Keep the words, not the styles of wherever they came from.
    event.preventDefault();
    undoable.current = 0;
    const text = event.clipboardData.getData("text/plain");
    const node = document.getSelection()?.anchorNode;
    const element = node instanceof Element ? node : node?.parentElement;
    const plain = pastePlain.current || !markdown || element?.closest("code, pre");
    pastePlain.current = false;
    const html = plain ? "" : markdownToHtml(text, actions);
    // Without any Markdown in it, it's only paragraphs and lines.
    if (!html || !/<(?!\/|p>|br>)/.test(html)) exec("insertText", text);
    // A few words go into the line they're pasted in.
    else exec("insertHTML", html.replace(/^<p>((?:(?!<\/p>).)*)<\/p>$/s, "$1"));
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
        "grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-lg border bg-surface text-sm shadow-xs transition-[border-color,box-shadow] duration-(--duration-fast)",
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
        onFocus={() => exec("defaultParagraphSeparator", "p")}
        onInput={onInput}
        onPaste={onPaste}
        onPointerDown={() => {
          undoable.current = 0;
        }}
        onKeyDown={(event) => {
          const mod = event.metaKey || event.ctrlKey;
          const key = event.key.toLowerCase();
          const composing = event.nativeEvent.isComposing;
          pastePlain.current = mod && event.shiftKey && key === "v";
          if (mod && !event.shiftKey && key === "z") {
            if (takeBack()) event.preventDefault();
          } else if (key === "enter" && !event.shiftKey && !mod && !composing) {
            undoable.current = 0;
            if (onEnter()) event.preventDefault();
          } else if (key === "backspace" && !mod && !event.altKey && !composing) {
            if (onBackspace()) event.preventDefault();
          } else if (key.startsWith("arrow")) undoable.current = 0;
          if (event.altKey && event.key === "F10") {
            event.preventDefault();
            focusToolbar();
          } else if (mod && key === "k" && actions.includes("link")) {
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
          "[&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.9em]",
          "[&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-xs [&_pre]:leading-relaxed",
          "[&_hr]:my-4 [&_hr]:border-border",
          "[&_h1]:mt-4 [&_h1]:mb-1 [&_h1]:text-2xl [&_h1]:font-semibold [&_h1]:first:mt-0",
          "[&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:first:mt-0",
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
            className={cn("flex items-center gap-0.5", !inverted && "flex-wrap")}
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

export { markdownToHtml, type RichTextAction, RichTextEditor, type RichTextEditorProps };
