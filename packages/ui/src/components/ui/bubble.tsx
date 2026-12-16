"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Chat messages: bubbles grouped by sender, with an avatar, name and time, a typing
 * indicator and a caret for text that's still streaming in.
 *
 *   <BubbleList aria-label="Conversation">
 *     <BubbleGroup from="assistant" avatar={<Avatar … />} name="Eira" time="09:41">
 *       <Bubble>Hi! What are we building today?</Bubble>
 *     </BubbleGroup>
 *     <BubbleGroup from="user">
 *       <Bubble>A settings page.</Bubble>
 *       <Bubble>With a dark mode toggle.</Bubble>
 *     </BubbleGroup>
 *     <BubbleGroup from="assistant"><BubbleTyping /></BubbleGroup>
 *   </BubbleList>
 *
 * Your own messages sit on the right in the primary colour; everyone else's sit on the left.
 * Bubbles from one sender stack with tighter corners on the side they share, like most
 * messaging apps. Each bubble springs up from its corner as it arrives; the list is a live
 * region, so screen readers announce new messages.
 */

type From = "user" | "assistant" | "system";

const GroupContext = React.createContext<{ from: From }>({ from: "assistant" });

/** The conversation. A polite live region, so new messages are read out as they arrive. */
function BubbleList({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="bubble-list"
      role="log"
      aria-live="polite"
      aria-relevant="additions"
      className={cn("flex flex-col gap-4", className)}
      {...props}
    />
  );
}

type BubbleGroupProps = React.ComponentProps<"div"> & {
  /** Who sent these messages. `user` sits on the right; `system` is centred and quiet. */
  from?: From;
  /** An Avatar, shown beside the group's last bubble. */
  avatar?: React.ReactNode;
  name?: React.ReactNode;
  /** When the messages were sent, as text ("09:41") or an element such as <time>. */
  time?: React.ReactNode;
  /** Shown under the last bubble, such as "Read" or "Delivered". */
  status?: React.ReactNode;
};

function BubbleGroup({
  from = "assistant",
  avatar,
  name,
  time,
  status,
  className,
  children,
  ...props
}: BubbleGroupProps) {
  const mine = from === "user";
  if (from === "system") {
    return (
      <GroupContext.Provider value={{ from }}>
        <div
          data-slot="bubble-group"
          data-from={from}
          className={cn("flex flex-col items-center gap-1 text-center", className)}
          {...props}
        >
          {children}
        </div>
      </GroupContext.Provider>
    );
  }
  return (
    <GroupContext.Provider value={{ from }}>
      <div
        data-slot="bubble-group"
        data-from={from}
        className={cn("group/bubbles flex items-end gap-2", mine && "flex-row-reverse", className)}
        {...props}
      >
        {avatar && <div className="mb-0.5 shrink-0">{avatar}</div>}
        <div
          className={cn("flex min-w-0 flex-1 flex-col gap-0.5", mine ? "items-end" : "items-start")}
        >
          {(name || time) && (
            <div
              className={cn(
                "mb-0.5 flex items-baseline gap-2 px-1 text-xs text-muted-foreground",
                mine && "flex-row-reverse",
              )}
            >
              {name && <span className="font-medium text-foreground">{name}</span>}
              {time && <span className="tabular-nums">{time}</span>}
            </div>
          )}
          {children}
          {status && <div className="mt-0.5 px-1 text-xs text-muted-foreground">{status}</div>}
        </div>
      </div>
    </GroupContext.Provider>
  );
}

const bubbleVariants = cva(
  [
    "relative w-fit max-w-[min(80%,40rem)] px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap",
    // Bubbles in a stack share tighter corners on the sender's side.
    "rounded-2xl",
  ],
  {
    variants: {
      from: {
        user: [
          "bg-primary text-primary-foreground",
          "[[data-slot=bubble]+&]:rounded-tr-md [&:has(+[data-slot=bubble])]:rounded-br-md",
        ],
        assistant: [
          "bg-muted text-foreground",
          "[[data-slot=bubble]+&]:rounded-tl-md [&:has(+[data-slot=bubble])]:rounded-bl-md",
        ],
        system: "bg-transparent px-2 py-0.5 text-xs text-muted-foreground",
      },
      variant: {
        default: "",
        outline: "border bg-transparent text-foreground",
        ghost: "bg-transparent px-1 text-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

type BubbleProps = React.ComponentProps<typeof motion.div> &
  Omit<VariantProps<typeof bubbleVariants>, "from"> & {
    /** Show a blinking caret after the text while it's still streaming in. */
    streaming?: boolean;
  };

function Bubble({ className, variant, streaming = false, children, ...props }: BubbleProps) {
  const { from } = React.useContext(GroupContext);
  const reduced = useReducedMotionConfig();
  const mine = from === "user";
  return (
    <motion.div
      data-slot="bubble"
      data-from={from}
      data-streaming={streaming || undefined}
      layout="position"
      initial={reduced ? false : { opacity: 0, y: 8, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={spring.smooth}
      style={{ transformOrigin: mine ? "bottom right" : "bottom left" }}
      className={cn(bubbleVariants({ from, variant }), className)}
      {...props}
    >
      {children as React.ReactNode}
      {streaming && <Caret />}
    </motion.div>
  );
}

function Caret() {
  return (
    <span
      aria-hidden="true"
      className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[0.2em] animate-pulse rounded-full bg-current motion-reduce:animate-none"
    />
  );
}

/** Three dots that bounce in turn, for when the other side is typing or thinking. */
function BubbleTyping({
  className,
  label = "Typing",
  ...props
}: React.ComponentProps<"div"> & { label?: string }) {
  const { from } = React.useContext(GroupContext);
  const reduced = useReducedMotionConfig();
  return (
    <motion.div
      data-slot="bubble"
      role="status"
      aria-label={label}
      initial={reduced ? false : { opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={spring.bouncy}
      style={{ transformOrigin: from === "user" ? "bottom right" : "bottom left" }}
      className={cn(bubbleVariants({ from }), "flex h-9 items-center gap-1 px-4", className)}
      {...(props as React.ComponentProps<typeof motion.div>)}
    >
      {[0, 1, 2].map((dot) => (
        <motion.span
          key={dot}
          aria-hidden="true"
          className="size-1.5 rounded-full bg-current opacity-60"
          animate={
            reduced ? { opacity: [0.3, 0.8, 0.3] } : { y: [0, -4, 0], opacity: [0.4, 1, 0.4] }
          }
          transition={{
            duration: 0.9,
            repeat: Number.POSITIVE_INFINITY,
            delay: dot * 0.15,
            ease: "easeInOut",
          }}
        />
      ))}
    </motion.div>
  );
}

/**
 * Actions for a message, like copy or retry. Inside a BubbleGroup they sit under the bubbles
 * and, on devices with a pointer, fade in when the group is hovered or focused.
 */
function BubbleActions({
  className,
  reveal = true,
  ...props
}: React.ComponentProps<"div"> & { reveal?: boolean }) {
  return (
    <div
      data-slot="bubble-actions"
      className={cn(
        "flex items-center gap-0.5 text-muted-foreground",
        reveal &&
          "pointer-fine:opacity-0 pointer-fine:transition-opacity pointer-fine:duration-(--duration-fast) pointer-fine:group-hover/bubbles:opacity-100 pointer-fine:group-focus-within/bubbles:opacity-100",
        className,
      )}
      {...props}
    />
  );
}

export {
  Bubble,
  BubbleActions,
  BubbleGroup,
  type BubbleGroupProps,
  BubbleList,
  type BubbleProps,
  BubbleTyping,
  bubbleVariants,
};
