"use client";

import { motion } from "motion/react";
import type * as React from "react";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A thin line between groups of content.
 *
 *   <Separator />
 *   <Separator orientation="vertical" className="h-5" />
 *   <Separator>or</Separator>
 *
 * Give it text to put a label in the middle of the line. With `reveal`, the line draws out
 * from its middle the first time it scrolls into view.
 */

type SeparatorProps = Omit<
  React.ComponentProps<"div">,
  "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd"
> & {
  orientation?: "horizontal" | "vertical";
  /** Purely visual, so screen readers skip it. Set false when it separates real sections. */
  decorative?: boolean;
  /** Draw the line out from the middle when it first scrolls into view. */
  reveal?: boolean;
};

/** `from` is the end a line grows from: its middle, or the end next to the label. */
function Line({
  vertical,
  reveal,
  from = "center",
}: {
  vertical: boolean;
  reveal: boolean;
  from?: "center" | "start" | "end";
}) {
  const axis = vertical ? "scaleY" : "scaleX";
  return (
    <motion.span
      aria-hidden="true"
      // Only a revealing line watches for scrolling into view.
      {...(reveal && {
        initial: { [axis]: 0 },
        whileInView: { [axis]: 1 },
        viewport: { once: true },
      })}
      transition={{ duration: duration.slow * 2, ease: ease.smooth }}
      className={cn(
        "block bg-border",
        vertical ? "w-px flex-1" : "h-px flex-1",
        from === "start" && (vertical ? "origin-top" : "origin-left"),
        from === "end" && (vertical ? "origin-bottom" : "origin-right"),
      )}
    />
  );
}

function Separator({
  orientation = "horizontal",
  decorative = true,
  reveal = false,
  className,
  children,
  ...props
}: SeparatorProps) {
  const vertical = orientation === "vertical";
  const semantics = decorative
    ? { role: "none" }
    : { role: "separator", "aria-orientation": orientation };

  return (
    <div
      data-slot="separator"
      data-orientation={orientation}
      {...semantics}
      className={cn(
        "flex shrink-0 items-center",
        vertical ? "h-full flex-col self-stretch" : "w-full",
        children != null && "gap-3 text-xs text-muted-foreground",
        className,
      )}
      {...props}
    >
      {children == null ? (
        <Line vertical={vertical} reveal={reveal} />
      ) : (
        <>
          <Line vertical={vertical} reveal={reveal} from="end" />
          <span className="shrink-0">{children}</span>
          <Line vertical={vertical} reveal={reveal} from="start" />
        </>
      )}
    </div>
  );
}

export { Separator, type SeparatorProps };
