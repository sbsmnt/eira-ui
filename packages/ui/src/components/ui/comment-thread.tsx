"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  findMentions,
  type Mention,
  MentionInput,
  type MentionItem,
} from "@/components/ui/mention-input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { type Reaction, Reactions } from "@/components/ui/reactions";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A conversation about one thing, with replies, mentions, reactions and a way to settle it.
 *
 *   <CommentThread
 *     comments={comments}
 *     me={me}
 *     people={team}
 *     quote="Free for anyone under 12"
 *     onReply={(text, mentions) => save(text)}
 *     resolved={resolved}
 *     onResolvedChange={setResolved}
 *   />
 *
 * The first comment starts the thread and the rest are replies to it. A long thread folds its
 * middle away. Leave out a handler and what it's for isn't offered: no `onReply`, no reply box.
 * Only your own comments can be edited and deleted. `onReply` and `onEdit` can return a
 * promise: the text stays until it's saved, and comes with a message if that fails.
 *
 * ⌘Enter sends, Escape stops editing. `CommentComposer` is the box on its own, for starting a
 * thread, and `CommentPin` places a thread on a page or a picture.
 */

type CommentAuthor = {
  id: string;
  name: string;
  /** An image URL. Without one, their initials. */
  avatar?: string;
};

type ThreadComment = {
  id: string;
  author: CommentAuthor;
  text: string;
  /** When, ready to show, such as "2 hours ago". */
  time?: React.ReactNode;
  edited?: boolean;
  reactions?: Reaction[];
};

function Face({ author, size = "sm" }: { author: CommentAuthor; size?: "xs" | "sm" }) {
  return (
    <Avatar size={size} aria-hidden="true">
      {author.avatar && <AvatarImage src={author.avatar} alt="" />}
      <AvatarFallback name={author.name} />
    </Avatar>
  );
}

const nobody: MentionItem[] = [];

/* -------------------------------------------------------------------------------------------- */
/* Writing                                                                                      */
/* -------------------------------------------------------------------------------------------- */

type CommentComposerProps = {
  /** Return a promise, and the text stays until it's saved. */
  onSend: (text: string, mentions: Mention[]) => unknown;
  /** Who can be mentioned with @. */
  people?: MentionItem[];
  /** Shows your avatar in front. */
  me?: CommentAuthor;
  defaultValue?: string;
  placeholder?: string;
  /** Names the text box. Default "Comment". */
  label?: string;
  sendLabel?: string;
  /** Adds a Cancel button, and Escape does the same. */
  onCancel?: () => void;
  autoFocus?: boolean;
  className?: string;
};

function CommentComposer({
  onSend,
  people = nobody,
  me,
  defaultValue = "",
  placeholder = "Write a comment…",
  label = "Comment",
  sendLabel = "Comment",
  onCancel,
  autoFocus = false,
  className,
}: CommentComposerProps) {
  const reduced = useReducedMotionConfig();
  const [text, setText] = React.useState(defaultValue);
  const [state, setState] = React.useState<"idle" | "sending" | "failed">("idle");
  const [focused, setFocused] = React.useState(autoFocus);
  const field = React.useRef<HTMLTextAreaElement>(null);
  const sources = React.useMemo(() => ({ "@": people }), [people]);
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Focus moves in by hand, so the caret is after the text rather than before it.
  React.useEffect(() => {
    if (!autoFocus || !field.current) return;
    field.current.focus();
    field.current.setSelectionRange(field.current.value.length, field.current.value.length);
  }, [autoFocus]);

  const ready = text.trim() !== "" && state !== "sending";
  const send = async () => {
    if (!ready) return;
    const words = text.trim();
    setState("sending");
    try {
      await onSend(words, findMentions(words, sources));
      if (!mounted.current) return;
      setText("");
      setState("idle");
    } catch {
      if (mounted.current) setState("failed");
    }
  };

  const open = focused || text !== "" || Boolean(onCancel);
  return (
    <form
      data-slot="comment-composer"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      className={cn("flex items-start gap-2.5", className)}
    >
      {me && <Face author={me} />}
      <div className="grid min-w-0 flex-1">
        <MentionInput
          ref={field}
          aria-label={label}
          rows={1}
          value={text}
          sources={sources}
          placeholder={placeholder}
          readOnly={state === "sending"}
          data-escape={onCancel ? "" : undefined}
          onValueChange={(next) => {
            setText(next);
            if (state === "failed") setState("idle");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              void send();
            } else if (event.key === "Escape" && onCancel) {
              event.preventDefault();
              onCancel();
            }
          }}
        />
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={
                reduced ? { duration: 0 } : { duration: duration.base, ease: ease.smooth }
              }
              // Room for the buttons' focus rings, which would be cut off otherwise.
              className="-mx-1 -mb-1 overflow-hidden px-1 pb-1"
            >
              <div className="flex items-center justify-end gap-2 pt-2">
                <span role="status" className="mr-auto text-xs text-destructive">
                  {state === "failed" && "That wasn't saved. Try again."}
                </span>
                {onCancel && (
                  <Button size="sm" variant="ghost" onClick={onCancel}>
                    Cancel
                  </Button>
                )}
                <Button
                  type="submit"
                  size="sm"
                  disabled={text.trim() === ""}
                  loading={state === "sending"}
                >
                  {sendLabel}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Reading                                                                                      */
/* -------------------------------------------------------------------------------------------- */

/** The text, with the people mentioned in it tinted. */
function Words({ text, people }: { text: string; people: MentionItem[] }) {
  const pieces: React.ReactNode[] = [];
  let at = 0;
  for (const { trigger, item, index } of findMentions(text, { "@": people })) {
    const mention = `${trigger}${item.label}`;
    pieces.push(
      text.slice(at, index),
      <span key={index} className="rounded-sm bg-primary/12 px-0.5 font-medium text-primary">
        {mention}
      </span>,
    );
    at = index + mention.length;
  }
  return (
    <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap">
      {pieces}
      {text.slice(at)}
    </p>
  );
}

type Handlers = {
  onEdit?: (id: string, text: string, mentions: Mention[]) => unknown;
  onDelete?: (id: string) => void;
  onReactionsChange?: (id: string, reactions: Reaction[]) => void;
};

function Entry({
  comment,
  mine,
  people,
  last,
  locked,
  onEdit,
  onDelete,
  onReactionsChange,
}: Handlers & {
  comment: ThreadComment;
  mine: boolean;
  people: MentionItem[];
  /** The last one has no line down to the next. */
  last: boolean;
  locked: boolean;
}) {
  const { id, author, text, time, edited, reactions = [] } = comment;
  const reduced = useReducedMotionConfig();
  const [mode, setMode] = React.useState<"read" | "edit" | "delete">("read");
  const more = React.useRef<HTMLButtonElement>(null);
  const keep = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (mode === "delete") keep.current?.focus();
  }, [mode]);
  // The menu's button comes back once the comment is read again, and takes the focus.
  const back = () => {
    setMode("read");
    requestAnimationFrame(() => more.current?.focus());
  };
  const menu = mine && !locked && mode === "read" && (onEdit || onDelete);
  const reacts = !locked && onReactionsChange;

  return (
    <motion.li
      layout={reduced ? false : "position"}
      data-slot="comment"
      data-comment={id}
      tabIndex={-1}
      initial={{ opacity: 0, y: reduced ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: duration.fast } }}
      transition={spring.smooth}
      className="group/comment relative flex gap-2.5 pb-4 outline-none last:pb-0"
    >
      {!last && (
        <span aria-hidden="true" className="absolute top-9 bottom-1 left-4 w-px bg-border" />
      )}
      <Face author={author} />
      <div className="grid min-w-0 flex-1 content-start gap-1">
        <div className="flex min-h-7 items-center gap-2 text-sm">
          <span className="truncate font-medium">{author.name}</span>
          <span className="shrink-0 text-xs text-muted-foreground">
            {time}
            {edited && " (edited)"}
          </span>
          {menu && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  ref={more}
                  type="button"
                  aria-label="Your comment"
                  className={cn(
                    "ml-auto grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none transition-[opacity,background-color,color] hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                    "focus-visible:opacity-100 group-hover/comment:opacity-100 data-[state=open]:bg-accent data-[state=open]:opacity-100 pointer-fine:opacity-0",
                  )}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="size-4"
                    aria-hidden="true"
                  >
                    <circle cx="5" cy="12" r="1.75" />
                    <circle cx="12" cy="12" r="1.75" />
                    <circle cx="19" cy="12" r="1.75" />
                  </svg>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="min-w-32"
                // Editing and deleting take the focus themselves.
                onCloseAutoFocus={(event) => mode !== "read" && event.preventDefault()}
              >
                {onEdit && (
                  <DropdownMenuItem onSelect={() => setMode("edit")}>Edit</DropdownMenuItem>
                )}
                {onDelete && (
                  <DropdownMenuItem variant="destructive" onSelect={() => setMode("delete")}>
                    Delete
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        {mode === "edit" && onEdit ? (
          <CommentComposer
            autoFocus
            label="Edit your comment"
            sendLabel="Save"
            people={people}
            defaultValue={text}
            onCancel={back}
            onSend={async (next, mentions) => {
              if (next !== text) await onEdit(id, next, mentions);
              back();
            }}
          />
        ) : (
          <Words text={text} people={people} />
        )}
        {mode === "delete" && (
          // biome-ignore lint/a11y/useSemanticElements: a question with two answers, not form fields
          <div
            role="group"
            aria-label="Delete this comment?"
            data-escape=""
            onKeyDown={(event) => {
              if (event.key !== "Escape") return;
              event.preventDefault();
              back();
            }}
            className="mt-1 flex flex-wrap items-center gap-2 rounded-md bg-destructive/10 py-1.5 pr-1.5 pl-3 text-sm"
          >
            <span className="mr-auto">Delete this comment?</span>
            <Button ref={keep} size="sm" variant="ghost" onClick={back}>
              Keep
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={(event) => {
                // The comment is going, so the focus goes to the list it was in.
                event.currentTarget.closest("ul")?.focus();
                onDelete?.(id);
              }}
            >
              Delete
            </Button>
          </div>
        )}
        {mode === "read" && (reacts || reactions.length > 0) && (
          <Reactions
            size="sm"
            className="mt-1"
            value={reactions}
            addable={Boolean(reacts)}
            disabled={!reacts}
            onValueChange={(next) => onReactionsChange?.(id, next)}
          />
        )}
      </div>
    </motion.li>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* The thread                                                                                   */
/* -------------------------------------------------------------------------------------------- */

type CommentThreadProps = Omit<React.ComponentProps<"section">, "children"> &
  Handlers & {
    /** Oldest first. The first one starts the thread. */
    comments: ThreadComment[];
    /** The person using the page, who can edit and delete their own comments. */
    me: CommentAuthor;
    /** Who can be mentioned with @. */
    people?: MentionItem[];
    /** The words the thread is about. */
    quote?: React.ReactNode;
    /** Shows the reply box. Return a promise, and the text stays until it's saved. */
    onReply?: (text: string, mentions: Mention[]) => unknown;
    /** A settled thread keeps its first comment and puts the rest away. */
    resolved?: boolean;
    /** Shows the button that settles the thread, and the one that opens it again. */
    onResolvedChange?: (resolved: boolean) => void;
    /** Fold the middle of the thread once there are more replies than this. Default 4. */
    foldAfter?: number;
    /**
     * Scrolls the comments and keeps the reply box in view, once `className` limits the height,
     * such as with `max-h-96`.
     */
    scroll?: boolean;
    /** Names the thread for screen readers. Default "Comments". */
    label?: string;
  };

function CommentThread({
  comments,
  me,
  people = nobody,
  quote,
  onReply,
  onEdit,
  onDelete,
  onReactionsChange,
  resolved = false,
  onResolvedChange,
  foldAfter = 4,
  scroll = false,
  label = "Comments",
  className,
  ...props
}: CommentThreadProps) {
  const reduced = useReducedMotionConfig();
  const [unfolded, setUnfolded] = React.useState(false);
  const list = React.useRef<HTMLUListElement>(null);
  const [first, ...replies] = comments;
  const folded = !unfolded && !resolved && replies.length > foldAfter;
  // Two stay in view, so there's always some of the latest to go on.
  const hidden = folded ? replies.slice(0, -2) : [];
  const shown = resolved ? [] : folded ? replies.slice(-2) : replies;
  const count = `${replies.length} ${replies.length === 1 ? "reply" : "replies"}`;

  const unfold = () => {
    const next = hidden[0]?.id;
    setUnfolded(true);
    // The button goes away, so the focus moves to the first comment it brought back.
    requestAnimationFrame(() =>
      list.current
        ?.querySelector<HTMLElement>(`[data-comment="${CSS.escape(next ?? "")}"]`)
        ?.focus(),
    );
  };

  const entry = (comment: ThreadComment, last: boolean) => (
    <Entry
      key={comment.id}
      comment={comment}
      mine={comment.author.id === me.id}
      people={people}
      last={last}
      locked={resolved}
      onEdit={onEdit}
      onDelete={onDelete}
      onReactionsChange={onReactionsChange}
    />
  );

  return (
    <section
      aria-label={label}
      data-slot="comment-thread"
      data-resolved={resolved || undefined}
      className={cn(
        "flex w-full flex-col gap-4 rounded-xl border bg-surface p-4 text-surface-foreground",
        className,
      )}
      {...props}
    >
      {(quote || onResolvedChange) && (
        <div className="flex items-start gap-3">
          {quote ? (
            <blockquote className="min-w-0 flex-1 border-l-2 border-amber-400 py-0.5 pl-3 text-sm text-muted-foreground">
              {quote}
            </blockquote>
          ) : (
            <span className="flex-1 self-center text-sm font-medium">{label}</span>
          )}
          {onResolvedChange && (
            <button
              type="button"
              aria-pressed={resolved}
              onClick={() => onResolvedChange(!resolved)}
              className={cn(
                "group/resolve flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                resolved && "text-emerald-700 hover:text-emerald-700 dark:text-emerald-400",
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
                <motion.circle
                  cx="12"
                  cy="12"
                  r="9"
                  initial={false}
                  animate={{ fillOpacity: resolved ? 0.18 : 0 }}
                  fill="currentColor"
                />
                <motion.path
                  d="m8 12.5 2.8 2.8L16.2 9.6"
                  initial={false}
                  animate={{ pathLength: resolved ? 1 : 0, opacity: resolved ? 1 : 0 }}
                  transition={
                    reduced ? { duration: 0 } : { duration: duration.slow, ease: ease.smooth }
                  }
                />
              </svg>
              {resolved ? "Resolved" : "Resolve"}
            </button>
          )}
        </div>
      )}
      <ul
        ref={list}
        tabIndex={-1}
        className={cn(
          "outline-none transition-opacity",
          resolved && "opacity-60",
          // Room at the sides for focus rings, which would be cut off otherwise.
          scroll && "-mx-4 min-h-0 overflow-y-auto overscroll-contain px-4",
        )}
      >
        {first && entry(first, shown.length === 0 && !folded)}
        {folded && (
          <li className="relative flex pb-4 pl-10.5">
            <span aria-hidden="true" className="absolute top-0 bottom-1 left-4 w-px bg-border" />
            <Button size="sm" variant="secondary" onClick={unfold}>
              Show {hidden.length} earlier {hidden.length === 1 ? "reply" : "replies"}
            </Button>
          </li>
        )}
        <AnimatePresence initial={false}>
          {shown.map((comment, index) => entry(comment, index === shown.length - 1))}
        </AnimatePresence>
      </ul>
      {resolved && replies.length > 0 && (
        <p className="pl-10.5 text-xs text-muted-foreground">
          {count}. Reopen the thread to see more.
        </p>
      )}
      {!resolved && onReply && (
        <CommentComposer
          me={me}
          people={people}
          onSend={onReply}
          label="Reply"
          sendLabel="Reply"
          placeholder={people.length > 0 ? "Reply, or @ someone…" : "Reply…"}
        />
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Pins                                                                                         */
/* -------------------------------------------------------------------------------------------- */

type CommentPinProps = {
  /** From 0 at the left of the box it's in to 1 at the right. The box needs `relative`. */
  x: number;
  /** From 0 at the top to 1 at the bottom. */
  y: number;
  /** Who started the thread. */
  author: CommentAuthor;
  /** How many comments there are. */
  count?: number;
  unread?: boolean;
  resolved?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The thread, or a composer for a new one. */
  children: React.ReactNode;
  className?: string;
};

/** A thread pinned to a place, which opens below it. */
function CommentPin({
  x,
  y,
  author,
  count = 1,
  unread = false,
  resolved = false,
  open,
  defaultOpen,
  onOpenChange,
  children,
  className,
}: CommentPinProps) {
  const reduced = useReducedMotionConfig();
  const name = [
    `Comment by ${author.name}`,
    count > 1 && `${count} comments`,
    unread && "unread",
    resolved && "resolved",
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <Popover open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <motion.div
        data-slot="comment-pin"
        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={spring.bouncy}
        style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
        // The sharp corner is what points at the place.
        className={cn("absolute z-10 -mt-9 origin-bottom-left", className)}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={name}
            className={cn(
              "relative flex cursor-pointer items-center gap-1.5 rounded-full rounded-bl-none border bg-surface p-1 text-xs font-medium text-surface-foreground shadow-md outline-none",
              "origin-bottom-left transition-[scale,box-shadow,opacity] duration-(--duration-base) ease-(--ease-spring) hover:scale-110 hover:shadow-lg focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:ring-2 data-[state=open]:ring-primary",
              resolved && "opacity-60",
            )}
          >
            <Face author={author} size="xs" />
            {count > 1 && <span className="pr-1.5 tabular-nums">{count}</span>}
            {unread && (
              <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-primary ring-2 ring-background" />
            )}
          </button>
        </PopoverTrigger>
      </motion.div>
      <PopoverContent
        align="start"
        // Below, it can slide sideways to fit; beside the pin, it would run off a phone's screen.
        side="bottom"
        aria-label={name}
        // Escape first closes what's open inside: a list of people, an edit, a question.
        onEscapeKeyDown={(event) => {
          const inside =
            event.target instanceof Element &&
            event.target.closest("[data-escape], [aria-autocomplete][aria-controls]");
          if (inside) event.preventDefault();
        }}
        // The thread brings its own box.
        className="w-84 max-w-[calc(100vw-1rem)] border-0 bg-transparent p-0 shadow-none *:shadow-lg"
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

export {
  type CommentAuthor,
  CommentComposer,
  type CommentComposerProps,
  CommentPin,
  type CommentPinProps,
  CommentThread,
  type CommentThreadProps,
  type ThreadComment,
};
