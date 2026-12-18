"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A conversation with an AI model: messages that scroll and stay pinned to the newest one,
 * answers written in Markdown that stream in word by word, numbered citations, source cards,
 * and actions to copy, retry or edit.
 *
 *   <ChatThread busy={streaming} className="h-[32rem]">
 *     <ChatMessage from="user" onEdit={resend}>
 *       <ChatMessageContent>How do I debounce a search box?</ChatMessageContent>
 *       <ChatMessageActions>
 *         <ChatEditAction />
 *       </ChatMessageActions>
 *     </ChatMessage>
 *     <ChatMessage from="assistant" avatar={<Avatar … />}>
 *       <ChatMarkdown streaming={streaming} sources={sources}>{answer}</ChatMarkdown>
 *       <ChatSources sources={sources} />
 *       <ChatMessageActions>
 *         <CopyButton value={answer} label="Copy answer" />
 *         <ChatAction label="Retry" onClick={retry}><RotateCcw /></ChatAction>
 *       </ChatMessageActions>
 *     </ChatMessage>
 *   </ChatThread>
 *
 * The thread follows new text as it streams in until you scroll up to read; then a button
 * rises to jump back down, with a dot when something new has arrived. While `busy`, the log
 * is marked aria-busy, so screen readers read the answer once it's complete rather than word
 * by word. The Markdown covers what models write: headings, lists, quotes, links, inline code,
 * bold and italic, and fenced code blocks, which render with a copy button (or your own
 * renderer, such as CodeBlock). Half-typed markers like a lone `**` stay hidden mid-stream.
 */

/* -------------------------------------------------------------------------------------------- */
/* Thread                                                                                       */
/* -------------------------------------------------------------------------------------------- */

type ChatThreadContextValue = { scrollToBottom: (behavior?: ScrollBehavior) => void };
const ChatThreadContext = React.createContext<ChatThreadContextValue | null>(null);

/** Distance from the bottom, in px, that still counts as "at the bottom". */
const STICK_DISTANCE = 32;

type ChatThreadProps = React.ComponentProps<"div"> & {
  /** A reply is streaming in: the log is aria-busy until it's done. */
  busy?: boolean;
  /** Follow new content while you're at the bottom. Default true. */
  autoScroll?: boolean;
  /** The jump-to-latest button's name. */
  jumpLabel?: string;
  /** Classes for the inner column that holds the messages, e.g. its width or padding. */
  contentClassName?: string;
};

function ChatThread({
  busy = false,
  autoScroll = true,
  jumpLabel = "Jump to the latest message",
  className,
  contentClassName,
  children,
  ...props
}: ChatThreadProps) {
  const reduced = Boolean(useReducedMotionConfig());
  const viewport = React.useRef<HTMLDivElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  // Whether to follow new content. A ref, because the resize observer reads it.
  const stuck = React.useRef(true);
  const lastTop = React.useRef(0);
  const [atBottom, setAtBottom] = React.useState(true);
  const [unseen, setUnseen] = React.useState(false);

  const scrollToBottom = React.useCallback(
    (behavior: ScrollBehavior = "smooth") => {
      const element = viewport.current;
      if (!element) return;
      stuck.current = true;
      setUnseen(false);
      element.scrollTo({ top: element.scrollHeight, behavior: reduced ? "auto" : behavior });
    },
    [reduced],
  );

  const onScroll = () => {
    const element = viewport.current;
    if (!element) return;
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
    const bottom = distance <= STICK_DISTANCE;
    // Only scrolling up lets go: content growing, or a smooth scroll on its way down, doesn't.
    if (bottom) {
      stuck.current = true;
      setUnseen(false);
    } else if (element.scrollTop < lastTop.current - 1) {
      stuck.current = false;
    }
    lastTop.current = element.scrollTop;
    setAtBottom(bottom);
  };

  // Start at the newest message.
  React.useLayoutEffect(() => {
    const element = viewport.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, []);

  // Follow the content as it grows, or note that something new arrived out of view.
  React.useEffect(() => {
    const element = viewport.current;
    const inner = content.current;
    if (!element || !inner) return;
    let lastHeight = inner.offsetHeight;
    const observer = new ResizeObserver(() => {
      const height = inner.offsetHeight;
      const grew = height > lastHeight + 1;
      lastHeight = height;
      if (!grew) return;
      if (autoScroll && stuck.current) {
        element.scrollTop = element.scrollHeight;
      } else {
        setUnseen(true);
      }
    });
    observer.observe(inner);
    return () => observer.disconnect();
  }, [autoScroll]);

  return (
    <ChatThreadContext.Provider value={{ scrollToBottom }}>
      <TooltipProvider delayDuration={300}>
        <div
          data-slot="chat-thread"
          className={cn("relative flex min-h-0 flex-col", className)}
          {...props}
        >
          <div
            ref={viewport}
            data-slot="chat-thread-viewport"
            onScroll={onScroll}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
          >
            <div
              ref={content}
              data-slot="chat-thread-content"
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              aria-busy={busy || undefined}
              className={cn(
                "mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6",
                contentClassName,
              )}
            >
              {children}
            </div>
          </div>
          <AnimatePresence>
            {!atBottom && (
              <motion.button
                key="jump"
                type="button"
                data-slot="chat-thread-jump"
                aria-label={jumpLabel}
                onClick={() => scrollToBottom()}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1, transition: spring.bouncy }}
                exit={
                  reduced
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        y: 8,
                        scale: 0.9,
                        transition: { duration: duration.fast, ease: ease.smooth },
                      }
                }
                whileTap={reduced ? undefined : { scale: 0.92 }}
                className={cn(
                  "absolute bottom-4 left-1/2 -ml-[1.125rem] inline-flex size-9 items-center justify-center rounded-full bg-foreground text-background shadow-lg outline-none",
                  "transition-colors hover:bg-foreground/85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                )}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4"
                >
                  <path d="M12 5v14M19 12l-7 7-7-7" />
                </svg>
                <AnimatePresence>
                  {unseen && (
                    <motion.span
                      key="dot"
                      data-slot="chat-thread-unseen"
                      aria-hidden="true"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1, transition: spring.bouncy }}
                      exit={{ scale: 0 }}
                      className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-background bg-primary"
                    />
                  )}
                </AnimatePresence>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </TooltipProvider>
    </ChatThreadContext.Provider>
  );
}

/** Scroll the surrounding ChatThread, e.g. down to the bottom when the user sends a message. */
function useChatThread() {
  const context = React.useContext(ChatThreadContext);
  if (!context) throw new Error("useChatThread must be used inside a ChatThread.");
  return context;
}

/* -------------------------------------------------------------------------------------------- */
/* Messages                                                                                     */
/* -------------------------------------------------------------------------------------------- */

type ChatMessageContextValue = {
  from: "user" | "assistant";
  editing: boolean;
  /** Set when the editor closes, so the Edit button takes focus back as it reappears. */
  refocus?: React.RefObject<boolean>;
  setEditing: (editing: boolean) => void;
  onEdit?: (text: string) => void;
};
const ChatMessageContext = React.createContext<ChatMessageContextValue>({
  from: "assistant",
  editing: false,
  setEditing: () => {},
});

type ChatMessageProps = Omit<React.ComponentProps<typeof motion.div>, "children"> & {
  /** `user` messages are bubbles on the right; `assistant` answers run full width. */
  from?: "user" | "assistant";
  /** An Avatar shown beside an assistant's answer. */
  avatar?: React.ReactNode;
  /** A name over the answer, such as the model's. */
  name?: React.ReactNode;
  /**
   * Makes a user message editable with ChatEditAction. Runs with the new text when saved,
   * so you can send it again.
   */
  onEdit?: (text: string) => void;
  children?: React.ReactNode;
};

function ChatMessage({
  from = "assistant",
  avatar,
  name,
  onEdit,
  className,
  children,
  ...props
}: ChatMessageProps) {
  const reduced = useReducedMotionConfig();
  const [editing, setEditing] = React.useState(false);
  const refocus = React.useRef(false);
  const mine = from === "user";
  return (
    <ChatMessageContext.Provider value={{ from, editing, setEditing, onEdit, refocus }}>
      <motion.div
        data-slot="chat-message"
        data-from={from}
        data-editing={editing || undefined}
        initial={reduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={spring.smooth}
        className={cn(
          "group/chat-message flex gap-3",
          mine ? "flex-col items-end" : "items-start",
          className,
        )}
        {...props}
      >
        {!mine && avatar && <div className="shrink-0">{avatar}</div>}
        {mine ? (
          children
        ) : (
          <div className="grid min-w-0 flex-1 gap-3">
            {name && <div className="text-sm font-medium leading-8">{name}</div>}
            {children}
          </div>
        )}
      </motion.div>
    </ChatMessageContext.Provider>
  );
}

/**
 * What was said. A user's text sits in a bubble; while it's being edited, the bubble widens
 * into a text box with Cancel and Save. Assistants' content is shown as it is.
 */
function ChatMessageContent({ className, children, ...props }: React.ComponentProps<"div">) {
  const { from, editing } = React.useContext(ChatMessageContext);
  if (from === "user" && editing && typeof children === "string") {
    return <ChatMessageEditor initial={children} />;
  }
  return (
    <motion.div
      layout={from === "user" ? "position" : false}
      data-slot="chat-message-content"
      className={cn(
        from === "user"
          ? "w-fit max-w-[min(85%,36rem)] rounded-2xl rounded-br-md bg-muted px-4 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap"
          : "min-w-0 text-sm leading-relaxed",
        className,
      )}
      {...(props as React.ComponentProps<typeof motion.div>)}
    >
      {children}
    </motion.div>
  );
}

function ChatMessageEditor({ initial }: { initial: string }) {
  const { setEditing, onEdit, refocus } = React.useContext(ChatMessageContext);
  const reduced = useReducedMotionConfig();
  const [text, setText] = React.useState(initial);
  const field = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    const element = field.current;
    if (!element) return;
    element.focus();
    element.setSelectionRange(element.value.length, element.value.length);
  }, []);

  const trimmed = text.trim();
  const close = () => {
    if (refocus) refocus.current = true;
    setEditing(false);
  };
  const save = () => {
    if (!trimmed) return;
    close();
    if (trimmed !== initial.trim()) onEdit?.(trimmed);
  };

  return (
    <motion.div
      layout={!reduced}
      data-slot="chat-message-editor"
      initial={reduced ? false : { opacity: 0.6 }}
      animate={{ opacity: 1 }}
      transition={spring.smooth}
      className="grid w-full max-w-[min(100%,36rem)] gap-2 rounded-2xl border bg-surface p-2 shadow-sm"
    >
      <textarea
        ref={field}
        aria-label="Edit message"
        value={text}
        rows={Math.min(8, Math.max(2, text.split("\n").length))}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            close();
          } else if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            save();
          }
        }}
        className="w-full resize-none bg-transparent px-2 py-1.5 text-sm leading-relaxed outline-none"
      />
      <div className="flex justify-end gap-1.5">
        <button
          type="button"
          onClick={close}
          className="h-8 rounded-md px-3 text-sm text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={save}
          disabled={!trimmed}
          className="h-8 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          Save
        </button>
      </div>
    </motion.div>
  );
}

/**
 * A row of actions under a message. On devices with a pointer they fade in when the message
 * is hovered or focused, except on the last answer, where they stay. Hidden while editing.
 */
function ChatMessageActions({
  className,
  reveal = true,
  ...props
}: React.ComponentProps<"div"> & {
  /** Fade in on hover. Set false to always show them. */
  reveal?: boolean;
}) {
  const { editing } = React.useContext(ChatMessageContext);
  if (editing) return null;
  return (
    <div
      data-slot="chat-message-actions"
      className={cn(
        "-ml-1.5 flex items-center gap-0.5 text-muted-foreground group-data-[from=user]/chat-message:-mr-1.5 group-data-[from=user]/chat-message:ml-0",
        reveal &&
          "pointer-fine:opacity-0 pointer-fine:transition-opacity pointer-fine:duration-(--duration-fast) pointer-fine:group-hover/chat-message:opacity-100 pointer-fine:group-focus-within/chat-message:opacity-100",
        className,
      )}
      {...props}
    />
  );
}

type ChatActionProps = React.ComponentProps<"button"> & {
  /** The action's name, shown in a tooltip and read by screen readers. */
  label: string;
};

/** An icon button for a message, with its name in a tooltip. */
function ChatAction({ label, className, children, ...props }: ChatActionProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          data-slot="chat-action"
          className={cn(
            "inline-flex size-8 items-center justify-center rounded-md outline-none [&_svg]:size-4 [&_svg]:shrink-0",
            "transition-[background-color,color,scale] duration-(--duration-fast) ease-(--ease-smooth) active:scale-90",
            "hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            "disabled:pointer-events-none disabled:opacity-50",
            className,
          )}
          {...props}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

/** Opens the message's editor. Needs `onEdit` on the ChatMessage. */
function ChatEditAction({
  label = "Edit",
  ...props
}: Omit<ChatActionProps, "label" | "children"> & { label?: string }) {
  const { setEditing, onEdit, refocus } = React.useContext(ChatMessageContext);
  const button = React.useRef<HTMLButtonElement>(null);
  // Back from editing: the button has just reappeared, so give it focus again.
  React.useEffect(() => {
    if (refocus?.current) {
      refocus.current = false;
      button.current?.focus();
    }
  }, [refocus]);
  if (!onEdit) return null;
  return (
    <ChatAction ref={button} label={label} onClick={() => setEditing(true)} {...props}>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21.17 6.81a2.83 2.83 0 0 0-4-4L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5Z" />
        <path d="m15 5 4 4" />
      </svg>
    </ChatAction>
  );
}

type ChatBranchPickerProps = Omit<React.ComponentProps<"div">, "onChange"> & {
  /** The answer being shown, from 0. */
  index: number;
  /** How many answers there are, e.g. after retries. */
  count: number;
  onIndexChange: (index: number) => void;
  /** Names the answers for screen readers. Default "Response". */
  itemLabel?: string;
};

/** Steps between alternative answers ("2 / 3"); the number rolls in the direction you went. */
function ChatBranchPicker({
  index,
  count,
  onIndexChange,
  itemLabel = "Response",
  className,
  ...props
}: ChatBranchPickerProps) {
  const reduced = useReducedMotionConfig();
  const previous = React.useRef(index);
  const direction = index >= previous.current ? 1 : -1;
  React.useEffect(() => {
    previous.current = index;
  }, [index]);
  if (count < 2) return null;
  const chevron = (d: string) => (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset's border and legend don't fit a toolbar row
    <div
      data-slot="chat-branch-picker"
      role="group"
      aria-label={`${itemLabel} ${index + 1} of ${count}`}
      className={cn("flex items-center text-xs text-muted-foreground", className)}
      {...props}
    >
      <ChatAction
        label={`Previous ${itemLabel.toLowerCase()}`}
        disabled={index <= 0}
        onClick={() => onIndexChange(index - 1)}
      >
        {chevron("m15 18-6-6 6-6")}
      </ChatAction>
      <span
        aria-hidden="true"
        className="relative inline-flex h-5 min-w-9 items-center justify-center overflow-hidden tabular-nums"
      >
        <AnimatePresence initial={false} mode="popLayout" custom={direction}>
          <motion.span
            key={index}
            custom={direction}
            variants={{
              enter: (d: number) => (reduced ? { opacity: 0 } : { y: d * 14, opacity: 0 }),
              center: { y: 0, opacity: 1 },
              exit: (d: number) => (reduced ? { opacity: 0 } : { y: d * -14, opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={spring.snappy}
          >
            {index + 1}
          </motion.span>
        </AnimatePresence>
        <span>&nbsp;/ {count}</span>
      </span>
      <ChatAction
        label={`Next ${itemLabel.toLowerCase()}`}
        disabled={index >= count - 1}
        onClick={() => onIndexChange(index + 1)}
      >
        {chevron("m9 18 6-6-6-6")}
      </ChatAction>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Sources                                                                                      */
/* -------------------------------------------------------------------------------------------- */

type ChatSource = {
  title: string;
  url: string;
  /** A line about the source, shown in its card. */
  description?: string;
};

function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function SourceMark({ url }: { url: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-4 shrink-0 items-center justify-center rounded-sm bg-foreground/10 text-[0.625rem] font-semibold uppercase text-foreground/70"
    >
      {hostname(url).charAt(0)}
    </span>
  );
}

type ChatSourcesProps = React.ComponentProps<"div"> & {
  sources: ChatSource[];
  /** Cards shown before a "+N more" button. Default 3. */
  max?: number;
  /** The heading over the cards. Default "Sources". */
  label?: string;
};

/** Cards for the sources an answer cites, numbered to match its [1] [2] markers. */
function ChatSources({
  sources,
  max = 3,
  label = "Sources",
  className,
  ...props
}: ChatSourcesProps) {
  const reduced = useReducedMotionConfig();
  const [expanded, setExpanded] = React.useState(false);
  const id = React.useId();
  if (sources.length === 0) return null;
  const shown = expanded ? sources : sources.slice(0, max);
  const hidden = sources.length - shown.length;
  return (
    <div data-slot="chat-sources" className={cn("grid gap-2", className)} {...props}>
      <p id={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </p>
      <ul aria-labelledby={id} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence initial={!reduced}>
          {shown.map((source, index) => (
            <motion.li
              key={source.url}
              layout={!reduced}
              initial={reduced ? false : { opacity: 0, y: 6, scale: 0.97 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: { ...spring.smooth, delay: (index % max) * 0.05 },
              }}
              exit={{ opacity: 0, scale: 0.97, transition: { duration: duration.fast } }}
            >
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className={cn(
                  "grid h-full gap-1 rounded-lg border bg-surface p-2.5 text-xs outline-none",
                  "transition-[background-color,border-color,translate] duration-(--duration-fast) ease-(--ease-smooth)",
                  "hover:-translate-y-0.5 hover:border-foreground/20 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                  <SourceMark url={source.url} />
                  <span className="truncate">{hostname(source.url)}</span>
                  <span className="ml-auto tabular-nums">{index + 1}</span>
                </span>
                <span className="line-clamp-2 font-medium text-foreground">{source.title}</span>
                {source.description && (
                  <span className="line-clamp-2 text-muted-foreground">{source.description}</span>
                )}
              </a>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {(hidden > 0 || expanded) && sources.length > max && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="w-fit rounded-md px-1.5 py-0.5 text-xs text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {expanded ? "Show fewer" : `+${hidden} more`}
        </button>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Markdown                                                                                     */
/* -------------------------------------------------------------------------------------------- */

type Block =
  | { type: "p"; text: string }
  | { type: "h"; level: 1 | 2 | 3; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[]; start: number }
  | { type: "quote"; text: string }
  | { type: "code"; lang: string; code: string; open: boolean }
  | { type: "hr" };

const FENCE = /^\s*(`{3,}|~{3,})\s*([\w+#.-]*)/;
const HEADING = /^(#{1,3})\s+(.*)$/;
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const BULLET = /^\s*[-*+]\s+(.*)$/;
const NUMBERED = /^\s*(\d{1,9})[.)]\s+(.*)$/;
const QUOTE = /^\s*>\s?(.*)$/;

function startsBlock(line: string) {
  return (
    FENCE.test(line) ||
    HEADING.test(line) ||
    RULE.test(line) ||
    BULLET.test(line) ||
    NUMBERED.test(line) ||
    QUOTE.test(line)
  );
}

/** Splits Markdown into blocks. An unclosed code fence runs to the end, as it does mid-stream. */
function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? "";
    const fence = line.match(FENCE);
    if (fence) {
      const marker = fence[1] ?? "```";
      const body: string[] = [];
      let open = true;
      i++;
      while (i < lines.length) {
        const next = lines[i] ?? "";
        i++;
        if (next.trim().startsWith(marker.charAt(0).repeat(marker.length))) {
          open = false;
          break;
        }
        body.push(next);
      }
      blocks.push({ type: "code", lang: fence[2] || "text", code: body.join("\n"), open });
      continue;
    }
    if (!line.trim()) {
      i++;
      continue;
    }
    const heading = line.match(HEADING);
    if (heading) {
      blocks.push({
        type: "h",
        level: (heading[1]?.length ?? 1) as 1 | 2 | 3,
        text: heading[2] ?? "",
      });
      i++;
      continue;
    }
    if (RULE.test(line)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }
    if (BULLET.test(line) || NUMBERED.test(line)) {
      const ordered = NUMBERED.test(line);
      const pattern = ordered ? NUMBERED : BULLET;
      const items: string[] = [];
      const start = ordered ? Number(line.match(NUMBERED)?.[1] ?? 1) : 1;
      while (i < lines.length) {
        const current = lines[i] ?? "";
        const match = current.match(pattern);
        if (match) {
          items.push((ordered ? match[2] : match[1]) ?? "");
        } else if (current.trim() && /^\s{2,}/.test(current) && items.length) {
          // An indented line carries on the item before it.
          items[items.length - 1] += ` ${current.trim()}`;
        } else {
          break;
        }
        i++;
      }
      blocks.push(ordered ? { type: "ol", items, start } : { type: "ul", items });
      continue;
    }
    if (QUOTE.test(line)) {
      const body: string[] = [];
      while (i < lines.length && QUOTE.test(lines[i] ?? "")) {
        body.push(lines[i]?.match(QUOTE)?.[1] ?? "");
        i++;
      }
      blocks.push({ type: "quote", text: body.join(" ") });
      continue;
    }
    const body: string[] = [line];
    i++;
    while (i < lines.length && (lines[i] ?? "").trim() && !startsBlock(lines[i] ?? "")) {
      body.push(lines[i] ?? "");
      i++;
    }
    blocks.push({ type: "p", text: body.join("\n") });
  }
  return blocks;
}

const INLINE =
  /(`+)([^`]+?)\1|\*\*(.+?)\*\*|(?<![\w*])\*(?!\s)([^*]+?)\*(?![\w*])|(?<!\w)_(?!\s)([^_]+?)_(?!\w)|\[([^\]]+)\]\(([^)\s]+)\)|\[(\d{1,3})\]/g;

function safeHref(href: string) {
  return /^(https?:|mailto:|\/|#)/i.test(href) ? href : undefined;
}

/**
 * While streaming: drop a marker that's only half there (a trailing `*`, a backtick, `[link`),
 * and close bold or inline code that's been opened but not closed yet, so it shows as bold or
 * code straight away instead of as stray asterisks.
 */
function tidyTail(text: string) {
  let out = text.replace(/(\*{1,2}|_|`+|\[[^\]\n]*|\[[^\]\n]*\]\([^)\n]*)$/, "");
  // Inside an open code fence, leave everything as typed.
  if ((out.match(/^\s*(```|~~~)/gm) ?? []).length % 2 === 1) return out;
  const tail = out.slice(out.lastIndexOf("\n\n") + 1);
  if ((tail.match(/`/g) ?? []).length % 2 === 1) return `${out}\``;
  if ((tail.replace(/`[^`]*`/g, "").match(/\*\*/g) ?? []).length % 2 === 1) out += "**";
  return out;
}

type InlineOptions = {
  sources: ChatSource[];
  /** Wrap each word in a span that fades in when it first appears. */
  words: boolean;
  renderCitation: NonNullable<ChatMarkdownProps["renderCitation"]>;
};

function renderWords(text: string, key: string, words: boolean): React.ReactNode {
  if (!words) return text;
  // Each word keeps its trailing space, so the split never changes the spacing.
  return text.split(/(?<=\s)(?=\S)/).map((word, index) => (
    <span
      // biome-ignore lint/suspicious/noArrayIndexKey: words only ever get added at the end.
      key={`${key}-${index}`}
      className="transition-opacity duration-(--duration-slow) ease-(--ease-smooth) starting:opacity-0"
    >
      {word}
    </span>
  ));
}

function renderInline(text: string, key: string, options: InlineOptions): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(INLINE)) {
    const at = match.index ?? 0;
    const [whole, , code, bold, italicStar, italicUnderscore, linkText, href, citation] = match;
    if (citation !== undefined && !options.sources[Number(citation) - 1]) continue;
    if (at > last) nodes.push(renderWords(text.slice(last, at), `${key}-t${index}`, options.words));
    const id = `${key}-${index}`;
    if (code !== undefined) {
      nodes.push(
        <code
          key={id}
          className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.85em] break-words"
        >
          {code}
        </code>,
      );
    } else if (bold !== undefined) {
      nodes.push(
        <strong key={id} className="font-semibold">
          {renderInline(bold, id, options)}
        </strong>,
      );
    } else if (italicStar !== undefined || italicUnderscore !== undefined) {
      nodes.push(
        <em key={id}>{renderInline(italicStar ?? italicUnderscore ?? "", id, options)}</em>,
      );
    } else if (linkText !== undefined && href !== undefined) {
      const safe = safeHref(href);
      nodes.push(
        safe ? (
          <a
            key={id}
            href={safe}
            target={safe.startsWith("http") ? "_blank" : undefined}
            rel={safe.startsWith("http") ? "noreferrer" : undefined}
            className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors duration-(--duration-fast) hover:decoration-foreground"
          >
            {renderInline(linkText, id, options)}
          </a>
        ) : (
          <React.Fragment key={id}>{renderInline(linkText, id, options)}</React.Fragment>
        ),
      );
    } else if (citation !== undefined) {
      const number = Number(citation);
      const source = options.sources[number - 1] as ChatSource;
      nodes.push(
        <React.Fragment key={id}>{options.renderCitation({ number, source })}</React.Fragment>,
      );
    } else {
      nodes.push(whole);
    }
    last = at + whole.length;
    index++;
  }
  if (last < text.length)
    nodes.push(renderWords(text.slice(last), `${key}-t${index}`, options.words));
  return nodes;
}

function Citation({ number, source }: { number: number; source: ChatSource }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <a
          href={source.url}
          target="_blank"
          rel="noreferrer"
          data-slot="chat-citation"
          aria-label={`Source ${number}: ${source.title}`}
          className={cn(
            "mx-0.5 inline-flex h-[1.35em] min-w-[1.35em] -translate-y-px items-center justify-center rounded-full bg-muted px-1 align-middle text-[0.7rem] font-medium text-muted-foreground tabular-nums no-underline outline-none",
            "transition-[background-color,color] duration-(--duration-fast) hover:bg-primary hover:text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          {number}
        </a>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-64">
        <span className="flex items-center gap-1.5 text-xs opacity-80">
          <SourceMark url={source.url} />
          {hostname(source.url)}
        </span>
        <span className="mt-0.5 block font-medium">{source.title}</span>
      </TooltipContent>
    </Tooltip>
  );
}

function DefaultCode({ code, lang }: { code: string; lang: string; streaming: boolean }) {
  return (
    <div data-slot="chat-code" className="overflow-hidden rounded-lg border bg-muted/40">
      <div className="flex h-9 items-center justify-between border-b pr-0.5 pl-3 text-xs text-muted-foreground">
        <span className="font-mono">{lang}</span>
        <CopyButton value={code} label="Copy code" />
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[0.8125rem] leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

type ChatMarkdownProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The Markdown, as it stands so far. */
  children: string;
  /** Still arriving: new words fade in, a caret follows the text and loose markers stay hidden. */
  streaming?: boolean;
  /** Sources for [1] [2] markers, which become numbered links with a preview on hover. */
  sources?: ChatSource[];
  /** Draws fenced code blocks, e.g. with CodeBlock. Defaults to a plain block with a copy button. */
  renderCode?: (props: { code: string; lang: string; streaming: boolean }) => React.ReactNode;
  /** Draws [1] [2] markers, e.g. with SourceCitation. Defaults to a link with a small preview. */
  renderCitation?: (props: { number: number; source: ChatSource }) => React.ReactNode;
};

const defaultCitation = (props: { number: number; source: ChatSource }) => <Citation {...props} />;

/** Markdown written by a model, rendered as it streams in. */
function ChatMarkdown({
  children,
  streaming = false,
  sources = [],
  renderCode,
  renderCitation = defaultCitation,
  className,
  ...props
}: ChatMarkdownProps) {
  const reduced = useReducedMotionConfig();
  const source = streaming ? tidyTail(children) : children;
  const blocks = React.useMemo(() => parseBlocks(source), [source]);
  const options: InlineOptions = { sources, words: streaming && !reduced, renderCitation };
  const renderBlock = renderCode ?? DefaultCode;
  const lastIndex = blocks.length - 1;
  const caret = streaming && <Caret />;

  return (
    <div
      data-slot="chat-markdown"
      data-streaming={streaming || undefined}
      className={cn("grid min-w-0 gap-3 text-sm leading-relaxed", className)}
      {...props}
    >
      {blocks.map((block, index) => {
        const key = `b${index}`;
        const end = index === lastIndex ? caret : null;
        switch (block.type) {
          case "h": {
            const Heading = `h${block.level + 2}` as "h3" | "h4" | "h5";
            return (
              <Heading
                key={key}
                className={cn(
                  "font-semibold tracking-tight text-foreground",
                  block.level === 1
                    ? "mt-2 text-lg"
                    : block.level === 2
                      ? "mt-1 text-base"
                      : "text-sm",
                )}
              >
                {renderInline(block.text, key, options)}
                {end}
              </Heading>
            );
          }
          case "ul":
          case "ol": {
            const List = block.type;
            return (
              <List
                key={key}
                start={block.type === "ol" && block.start !== 1 ? block.start : undefined}
                className={cn(
                  "grid gap-1.5 pl-5 marker:text-muted-foreground",
                  block.type === "ul" ? "list-disc" : "list-decimal",
                )}
              >
                {block.items.map((item, itemIndex) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: items only ever get added at the end.
                  <li key={itemIndex} className="pl-1">
                    {renderInline(item, `${key}-${itemIndex}`, options)}
                    {itemIndex === block.items.length - 1 && end}
                  </li>
                ))}
              </List>
            );
          }
          case "quote":
            return (
              <blockquote key={key} className="border-l-2 pl-3 text-muted-foreground">
                {renderInline(block.text, key, options)}
                {end}
              </blockquote>
            );
          case "code":
            return (
              <React.Fragment key={key}>
                {renderBlock({
                  code: block.code,
                  lang: block.lang,
                  streaming: streaming && block.open,
                })}
              </React.Fragment>
            );
          case "hr":
            return <hr key={key} className="my-1 border-border" />;
          default:
            return (
              <p key={key} className="break-words whitespace-pre-wrap">
                {renderInline(block.text, key, options)}
                {end}
              </p>
            );
        }
      })}
      {streaming && blocks.length === 0 && (
        <p>
          <Caret />
        </p>
      )}
    </div>
  );
}

function Caret() {
  return (
    <span
      aria-hidden="true"
      data-slot="chat-caret"
      className="ml-0.5 inline-block size-2.5 translate-y-[-0.05em] animate-pulse rounded-full bg-foreground align-middle motion-reduce:animate-none"
    />
  );
}

export {
  ChatAction,
  type ChatActionProps,
  ChatBranchPicker,
  type ChatBranchPickerProps,
  ChatEditAction,
  ChatMarkdown,
  type ChatMarkdownProps,
  ChatMessage,
  ChatMessageActions,
  ChatMessageContent,
  type ChatMessageProps,
  type ChatSource,
  ChatSources,
  type ChatSourcesProps,
  ChatThread,
  type ChatThreadProps,
  parseBlocks,
  useChatThread,
};
