"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Events in order: an activity feed, an order's journey, a changelog.
 *
 *   <Timeline>
 *     <TimelineItem status="complete" title="Order placed" time="09:12" dateTime="2026-03-02T09:12">
 *       Paid with a card ending 4242.
 *     </TimelineItem>
 *     <TimelineItem status="current" title="Out for delivery" />
 *     <TimelineItem title="Delivered" />
 *   </Timeline>
 *
 * As the timeline scrolls into view, each event fades in after the one before and the line
 * between them draws itself; the current event's marker pulses softly. Horizontal, it runs
 * left to right and scrolls sideways when it doesn't fit.
 */

type TimelineStatus = "complete" | "current" | "upcoming" | "error";
type TimelineOrientation = "vertical" | "horizontal";

const TimelineContext = React.createContext<{ orientation: TimelineOrientation; animate: boolean }>(
  { orientation: "vertical", animate: true },
);
const IndexContext = React.createContext({ index: 0, last: true });

type TimelineProps = React.ComponentProps<"ol"> & {
  orientation?: TimelineOrientation;
  /** Reveal the events as the timeline scrolls into view. Default true. */
  animate?: boolean;
};

function Timeline({
  orientation = "vertical",
  animate = true,
  className,
  children,
  ...props
}: TimelineProps) {
  const items = React.Children.toArray(children).filter(React.isValidElement);
  return (
    <TimelineContext.Provider value={{ orientation, animate }}>
      <ol
        data-slot="timeline"
        data-orientation={orientation}
        className={cn(
          orientation === "vertical"
            ? "grid"
            : "flex overflow-x-auto pb-2 [scrollbar-width:thin] [scrollbar-color:var(--color-border)_transparent]",
          className,
        )}
        {...props}
      >
        {items.map((child, index) => (
          <IndexContext.Provider
            key={child.key ?? index}
            value={{ index, last: index === items.length - 1 }}
          >
            {child}
          </IndexContext.Provider>
        ))}
      </ol>
    </TimelineContext.Provider>
  );
}

type TimelineItemProps = Omit<React.ComponentProps<"li">, "title"> & {
  title: React.ReactNode;
  /** When it happened, as shown. */
  time?: React.ReactNode;
  /** The same moment, machine-readable, for the <time> element. */
  dateTime?: string;
  status?: TimelineStatus;
  /** Replaces the dot in the marker, such as an icon or an avatar. */
  icon?: React.ReactNode;
};

const statusText: Record<TimelineStatus, string> = {
  complete: "done",
  current: "in progress",
  upcoming: "not yet",
  error: "failed",
};

function Marker({ status, icon }: { status: TimelineStatus; icon?: React.ReactNode }) {
  const reduced = useReducedMotionConfig();
  return (
    <span className="relative flex size-6 shrink-0 items-center justify-center">
      {status === "current" && !reduced && (
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-primary/25"
          animate={{ scale: [1, 1.7], opacity: [0.7, 0] }}
          transition={{ duration: 1.6, ease: "easeOut", repeat: Number.POSITIVE_INFINITY }}
        />
      )}
      <span
        className={cn(
          "relative flex items-center justify-center rounded-full [&_svg]:size-3.5",
          icon ? "size-6 border bg-surface" : "size-3",
          status === "complete" && (icon ? "border-primary/40 text-primary" : "bg-primary"),
          status === "current" &&
            (icon
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-primary ring-4 ring-primary/20"),
          status === "upcoming" &&
            (icon ? "text-muted-foreground" : "border-2 border-border bg-surface"),
          status === "error" &&
            (icon
              ? "border-destructive bg-destructive text-white"
              : "bg-destructive ring-4 ring-destructive/20"),
        )}
      >
        {icon}
      </span>
    </span>
  );
}

function TimelineItem({
  title,
  time,
  dateTime,
  status = "complete",
  icon,
  className,
  children,
  ...props
}: TimelineItemProps) {
  const { orientation, animate } = React.useContext(TimelineContext);
  const { index, last } = React.useContext(IndexContext);
  const reduced = useReducedMotionConfig();
  const vertical = orientation === "vertical";
  const reveal = animate && !reduced;
  // Each event arrives a beat after the one before, and its line draws once it's there.
  const delay = Math.min(index, 8) * 0.08;
  // The line after an event is solid once the event is done.
  const passed = status === "complete";

  const line = !last && (
    <motion.span
      aria-hidden="true"
      initial={reveal ? (vertical ? { scaleY: 0 } : { scaleX: 0 }) : false}
      whileInView={reveal ? (vertical ? { scaleY: 1 } : { scaleX: 1 }) : undefined}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: duration.slow * 1.5, ease: ease.smooth, delay: delay + 0.12 }}
      className={cn(
        vertical ? "w-px flex-1 origin-top" : "h-px flex-1 origin-left",
        // Solid once passed; dashed for what's still to come.
        passed
          ? "bg-primary/60"
          : vertical
            ? "bg-[linear-gradient(to_bottom,var(--color-border)_60%,transparent_0)] bg-[length:1px_6px]"
            : "bg-[linear-gradient(to_right,var(--color-border)_60%,transparent_0)] bg-[length:6px_1px]",
      )}
    />
  );

  const timeElement = time && (
    <time dateTime={dateTime} className="text-xs text-muted-foreground tabular-nums">
      {time}
    </time>
  );

  return (
    <motion.li
      data-slot="timeline-item"
      data-status={status}
      aria-current={status === "current" ? "step" : undefined}
      initial={reveal ? { opacity: 0, [vertical ? "y" : "x"]: 10 } : false}
      whileInView={reveal ? { opacity: 1, x: 0, y: 0 } : undefined}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ ...spring.smooth, delay }}
      className={cn(vertical ? "flex gap-3" : "flex min-w-44 flex-1 flex-col gap-3", className)}
      {...(props as React.ComponentProps<typeof motion.li>)}
    >
      {vertical ? (
        <>
          <div className="flex flex-col items-center">
            <Marker status={status} icon={icon} />
            {line && <span className="my-1 flex flex-1">{line}</span>}
          </div>
          <div className={cn("min-w-0 flex-1 pt-0.5", !last && "pb-6")}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <p
                className={cn(
                  "text-sm font-medium",
                  status === "upcoming" && "text-muted-foreground",
                  status === "error" && "text-destructive",
                )}
              >
                {title}
                <span className="sr-only">, {statusText[status]}</span>
              </p>
              {timeElement}
            </div>
            {children && <div className="mt-1 text-sm text-muted-foreground">{children}</div>}
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center gap-1">
            <Marker status={status} icon={icon} />
            {line && <span className="mx-1 flex flex-1 items-center">{line}</span>}
          </div>
          <div className="min-w-0 pr-4">
            {timeElement}
            <p
              className={cn(
                "text-sm font-medium",
                status === "upcoming" && "text-muted-foreground",
                status === "error" && "text-destructive",
              )}
            >
              {title}
              <span className="sr-only">, {statusText[status]}</span>
            </p>
            {children && <div className="mt-1 text-sm text-muted-foreground">{children}</div>}
          </div>
        </>
      )}
    </motion.li>
  );
}

export {
  Timeline,
  TimelineItem,
  type TimelineItemProps,
  type TimelineOrientation,
  type TimelineProps,
  type TimelineStatus,
};
