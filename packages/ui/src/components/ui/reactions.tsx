"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { EmojiPickerPopover } from "@/components/ui/emoji-picker";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A row of emoji reactions with counts, like under a message or a pull request.
 *
 *   <Reactions defaultValue={[{ emoji: "👍", count: 3, reacted: true }]} />
 *   <Reactions value={reactions} onValueChange={save} you="Sam" />
 *
 * Click a reaction to add or take back yours: the emoji pops, a few copies float up, and the
 * count rolls. A reaction no one has any more leaves the row. The add button opens the Emoji
 * Picker, or offers `quick` reactions first. With `people`, hovering a reaction says who
 * reacted. Controlled with `value` and `onValueChange`, or not with `defaultValue`.
 */

type Reaction = {
  emoji: string;
  count: number;
  /** Whether the person using the page has reacted with it. */
  reacted?: boolean;
  /** Who reacted, for the tooltip, not counting the person using the page. */
  people?: string[];
  /** Its name for screen readers, such as "thumbs up". The picker fills it in. */
  name?: string;
};

type ReactionsProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & {
  value?: Reaction[];
  defaultValue?: Reaction[];
  onValueChange?: (reactions: Reaction[]) => void;
  /** Called with the emoji and whether it's now on, as the person reacts or takes it back. */
  onReact?: (emoji: string, reacted: boolean) => void;
  /** A few reactions offered in a row on the add button, before the full picker. */
  quick?: string[];
  /** How the person using the page is named in tooltips. Default "You". */
  you?: string;
  /** Show the add button. Default true. */
  addable?: boolean;
  size?: "sm" | "md";
  disabled?: boolean;
};

/** Toggles the person's reaction with an emoji, adding or dropping it from the row. */
function toggleReaction(reactions: Reaction[], emoji: string, name?: string): Reaction[] {
  const existing = reactions.find((reaction) => reaction.emoji === emoji);
  if (!existing) return [...reactions, { emoji, count: 1, reacted: true, name }];
  const reacted = !existing.reacted;
  const count = Math.max(0, existing.count + (reacted ? 1 : -1));
  if (count === 0) return reactions.filter((reaction) => reaction !== existing);
  return reactions.map((reaction) =>
    reaction === existing ? { ...reaction, count, reacted } : reaction,
  );
}

/** "Ana, Ben and 3 others", from the people who reacted. */
function whoReacted(reaction: Reaction, you: string) {
  const names = [...(reaction.reacted ? [you] : []), ...(reaction.people ?? [])];
  const others = reaction.count - names.length;
  const shown = names.slice(0, 3);
  const rest = others + names.length - shown.length;
  if (shown.length === 0) return `${reaction.count} ${reaction.count === 1 ? "person" : "people"}`;
  if (rest > 0) return `${shown.join(", ")} and ${rest} ${rest === 1 ? "other" : "others"}`;
  if (shown.length === 1) return shown[0];
  return `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`;
}

/** A few copies of the emoji that float up and fade, when someone reacts. */
function Burst({ emoji }: { emoji: string }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      {[-1, 0, 1].map((side) => (
        <motion.span
          key={side}
          className="absolute top-1/2 left-1/2 text-xs"
          initial={{ x: "-50%", y: "-50%", opacity: 1, scale: 0.6 }}
          animate={{
            x: `calc(-50% + ${side * 14}px)`,
            y: ["-50%", `calc(-50% - ${26 + Math.abs(side) * -6}px)`],
            opacity: [1, 1, 0],
            scale: [0.6, 1, 0.8],
            rotate: side * 20,
          }}
          transition={{ duration: 0.6, ease: "easeOut", delay: Math.abs(side) * 0.04 }}
        >
          {emoji}
        </motion.span>
      ))}
    </span>
  );
}

function ReactionChip({
  reaction,
  you,
  size,
  disabled,
  onToggle,
}: {
  reaction: Reaction;
  you: string;
  size: "sm" | "md";
  disabled?: boolean;
  onToggle: () => void;
}) {
  const reduced = useReducedMotionConfig();
  // Counts up each time the person adds their reaction, to replay the pop and the burst.
  const [bursts, setBursts] = React.useState(0);
  const name = reaction.name ?? reaction.emoji;
  const who = whoReacted(reaction, you);
  const label = `${name}: ${reaction.count} ${reaction.count === 1 ? "reaction" : "reactions"}${
    reaction.reacted ? ", including yours" : ""
  }`;

  return (
    <motion.span
      layout={!reduced}
      initial={reduced ? false : { opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
      transition={spring.snappy}
      className="inline-flex"
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-pressed={Boolean(reaction.reacted)}
            aria-label={label}
            disabled={disabled}
            data-slot="reaction"
            onClick={() => {
              if (!reaction.reacted) setBursts((count) => count + 1);
              onToggle();
            }}
            className={cn(
              "relative inline-flex items-center gap-1.5 rounded-full border font-medium tabular-nums outline-none",
              "transition-[background-color,border-color,color,scale] duration-(--duration-fast) active:scale-92",
              "focus-visible:ring-3 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50",
              size === "sm" ? "h-6 px-2 text-xs" : "h-8 px-2.5 text-sm",
              reaction.reacted
                ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
                : "border-border bg-surface text-muted-foreground hover:border-ring/40 hover:text-foreground",
            )}
          >
            <motion.span
              key={bursts}
              aria-hidden="true"
              className={cn("relative leading-none", size === "sm" ? "text-sm" : "text-base")}
              initial={false}
              animate={
                bursts > 0 && !reduced
                  ? { scale: [1, 1.45, 0.9, 1], rotate: [0, -14, 8, 0] }
                  : { scale: 1, rotate: 0 }
              }
              transition={{ duration: 0.45, ease: "easeOut" }}
            >
              {reaction.emoji}
              {bursts > 0 && !reduced && <Burst key={bursts} emoji={reaction.emoji} />}
            </motion.span>
            <NumberTicker value={reaction.count} aria-hidden="true" />
          </button>
        </TooltipTrigger>
        <TooltipContent>
          {who} reacted with {reaction.emoji}
        </TooltipContent>
      </Tooltip>
    </motion.span>
  );
}

function AddIcon({ className }: { className?: string }) {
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
      <path d="M22 11v1a10 10 0 1 1-9-10M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01M16 5h6M19 2v6" />
    </svg>
  );
}

function Reactions({
  value,
  defaultValue = [],
  onValueChange,
  onReact,
  quick,
  you = "You",
  addable = true,
  size = "md",
  disabled = false,
  className,
  ...props
}: ReactionsProps) {
  const reduced = useReducedMotionConfig();
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const reactions = value ?? uncontrolled;
  const [quickOpen, setQuickOpen] = React.useState(false);

  const toggle = (emoji: string, name?: string) => {
    const next = toggleReaction(reactions, emoji, name);
    if (value === undefined) setUncontrolled(next);
    onValueChange?.(next);
    onReact?.(emoji, Boolean(next.find((reaction) => reaction.emoji === emoji)?.reacted));
  };

  /** Adds the person's reaction, or leaves it if they've already reacted with it. */
  const add = (emoji: string, name?: string) => {
    if (reactions.find((reaction) => reaction.emoji === emoji)?.reacted) return;
    toggle(emoji, name);
  };

  const addButton = (
    <button
      type="button"
      aria-label="Add reaction"
      disabled={disabled}
      className={cn(
        "group/add inline-grid place-items-center rounded-full border border-dashed text-muted-foreground outline-none",
        "transition-[background-color,color,border-color,scale] duration-(--duration-fast) hover:border-ring/50 hover:text-foreground active:scale-92",
        "focus-visible:ring-3 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 data-[state=open]:border-ring/50 data-[state=open]:text-foreground",
        size === "sm" ? "size-6" : "size-8",
      )}
    >
      <AddIcon
        className={cn(
          "transition-transform duration-(--duration-base) ease-(--ease-spring) group-hover/add:scale-115 group-hover/add:-rotate-12",
          size === "sm" ? "size-3.5" : "size-4",
        )}
      />
    </button>
  );

  return (
    <TooltipProvider>
      {/* biome-ignore lint/a11y/useSemanticElements: a row of reaction buttons, not a form group */}
      <div
        role="group"
        aria-label="Reactions"
        data-slot="reactions"
        className={cn("flex flex-wrap items-center gap-1.5", className)}
        {...props}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {reactions.map((reaction) => (
            <ReactionChip
              key={reaction.emoji}
              reaction={reaction}
              you={you}
              size={size}
              disabled={disabled}
              onToggle={() => toggle(reaction.emoji, reaction.name)}
            />
          ))}
          {addable && (
            <motion.span
              key="add"
              layout={!reduced}
              transition={spring.snappy}
              className="relative inline-flex"
            >
              {quick && quick.length > 0 ? (
                <QuickReactions
                  quick={quick}
                  open={quickOpen}
                  onOpenChange={setQuickOpen}
                  onPick={(emoji, name) => {
                    setQuickOpen(false);
                    add(emoji, name);
                  }}
                >
                  {addButton}
                </QuickReactions>
              ) : (
                <EmojiPickerPopover
                  align="start"
                  onSelect={(emoji, details) => add(emoji, details.name)}
                >
                  {addButton}
                </EmojiPickerPopover>
              )}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </TooltipProvider>
  );
}

/** A short row of reactions on the add button, with the full picker one step further. */
function QuickReactions({
  quick,
  open,
  onOpenChange,
  onPick,
  children,
}: {
  quick: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (emoji: string, name?: string) => void;
  children: React.ReactElement;
}) {
  const reduced = useReducedMotionConfig();
  const [more, setMore] = React.useState(false);
  React.useEffect(() => {
    if (!open) setMore(false);
  }, [open]);

  return (
    <EmojiPickerPopover
      open={open}
      onOpenChange={onOpenChange}
      align="start"
      onSelect={(emoji, details) => onPick(emoji, details.name)}
      // Until "More" is chosen, the panel is the short row instead of the picker.
      panel={
        more ? undefined : (
          // biome-ignore lint/a11y/useSemanticElements: a row of buttons, not a form group
          <div
            role="group"
            aria-label="Quick reactions"
            className="flex items-center gap-0.5 rounded-full border bg-surface p-1 shadow-xl"
          >
            {quick.map((emoji, index) => (
              <motion.button
                key={emoji}
                type="button"
                aria-label={`React with ${emoji}`}
                initial={reduced ? false : { opacity: 0, y: 8, scale: 0.6 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ ...spring.bouncy, delay: reduced ? 0 : index * 0.03 }}
                whileHover={reduced ? undefined : { scale: 1.3, y: -3 }}
                whileTap={reduced ? undefined : { scale: 0.9 }}
                onClick={() => onPick(emoji)}
                className="grid size-9 place-items-center rounded-full text-xl outline-none focus-visible:bg-accent"
              >
                {emoji}
              </motion.button>
            ))}
            <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border" />
            <button
              type="button"
              aria-label="More emoji"
              onClick={() => setMore(true)}
              className="grid size-9 place-items-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:bg-accent"
            >
              <AddIcon className="size-4" />
            </button>
          </div>
        )
      }
    >
      {children}
    </EmojiPickerPopover>
  );
}

export { type Reaction, Reactions, type ReactionsProps, toggleReaction };
