"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { createPortal } from "react-dom";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * One bar split into shares, with a legend: sales by size, traffic by source, a budget by
 * team.
 *
 *   <SegmentedBar
 *     label="Orders by size"
 *     data={[
 *       { name: "S", value: 320 },
 *       { name: "M", value: 610 },
 *       { name: "L", value: 480 },
 *       { name: "XL", value: 150 },
 *     ]}
 *   />
 *   <SegmentedBar label="Budget" data={teams} legend="value" format={{ style: "currency", currency: "EUR" }} />
 *
 * Segments grow in from the left when the bar scrolls into view and resize smoothly when the
 * data changes. Pointing at a segment or its legend entry lifts it, dims the rest and shows
 * its value and share. The legend carries every value as text, so the bar itself is hidden
 * from screen readers.
 */

type SegmentedBarItem = {
  name: string;
  value: number;
  /** Any CSS colour. Defaults to the chart colours, in turn. */
  color?: string;
};

type SegmentedBarProps = Omit<React.ComponentProps<"div">, "children"> & {
  data: SegmentedBarItem[];
  /** Names the bar for screen readers and heads the legend's list. */
  label: string;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** What the legend shows beside each name; "none" hides the legend. */
  legend?: "share" | "value" | "both" | "none";
  /** "sm" is a slim bar for table rows and cards. */
  size?: "sm" | "md";
};

const palette = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

/** Whether the element has scrolled into view, once. */
function useSeen(ref: React.RefObject<Element | null>) {
  const [seen, setSeen] = React.useState(false);
  React.useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return seen;
}

/** The element's place in the window while `active`, kept current as the page scrolls. */
function useAnchor(ref: React.RefObject<HTMLElement | null>, active: boolean) {
  const [rect, setRect] = React.useState<DOMRect | null>(null);
  React.useLayoutEffect(() => {
    if (!active) return;
    const measure = () => {
      if (ref.current) setRect(ref.current.getBoundingClientRect());
    };
    measure();
    window.addEventListener("scroll", measure, { capture: true, passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure, { capture: true });
      window.removeEventListener("resize", measure);
    };
  }, [ref, active]);
  return active ? rect : null;
}

function SegmentedBar({
  data,
  label,
  format,
  locale,
  legend = "share",
  size = "md",
  className,
  ...props
}: SegmentedBarProps) {
  const reduced = useReducedMotionConfig();
  const ref = React.useRef<HTMLDivElement>(null);
  const bar = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const [active, setActive] = React.useState<string | null>(null);

  const total = data.reduce((sum, item) => sum + Math.max(0, item.value), 0) || 1;
  const number = new Intl.NumberFormat(locale, format);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });

  let start = 0;
  const segments = data.map((item, index) => {
    const share = Math.max(0, item.value) / total;
    const segment = {
      ...item,
      share,
      start,
      color: item.color ?? palette[index % palette.length],
    };
    start += share;
    return segment;
  });
  const current = segments.find((segment) => segment.name === active);
  // Keep the tooltip inside the bar near its ends.
  const tipAt = current ? Math.min(0.88, Math.max(0.12, current.start + current.share / 2)) : 0;
  const anchor = useAnchor(bar, current !== undefined);
  // Above the bar, unless there's no room above it in the window.
  const below = anchor ? anchor.top < 72 : false;

  return (
    <div
      ref={ref}
      data-slot="segmented-bar"
      className={cn("grid gap-3", className)}
      onPointerLeave={() => setActive(null)}
      {...props}
    >
      <div className="relative">
        <div
          ref={bar}
          aria-hidden="true"
          className={cn("flex w-full gap-0.5", size === "sm" ? "h-2" : "h-3.5")}
        >
          {segments.map((segment, index) =>
            segment.share > 0 ? (
              <motion.div
                key={segment.name}
                data-slot="segmented-bar-segment"
                onPointerEnter={() => setActive(segment.name)}
                className="h-full min-w-0 first:rounded-l-full last:rounded-r-full"
                style={{ backgroundColor: segment.color }}
                initial={false}
                animate={{
                  flexGrow: seen ? segment.share : 0,
                  opacity: active && active !== segment.name ? 0.35 : 1,
                  scaleY: active === segment.name ? 1.35 : 1,
                }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : {
                        flexGrow: { ...spring.smooth, delay: seen ? index * 0.06 : 0 },
                        opacity: { duration: duration.fast },
                        scaleY: spring.snappy,
                      }
                }
              />
            ) : null,
          )}
        </div>
        {/* In a portal on the body, so a card or scroll area around the bar can't clip it. */}
        {typeof document !== "undefined" &&
          createPortal(
            <AnimatePresence>
              {current && anchor && (
                <motion.div
                  aria-hidden="true"
                  data-slot="segmented-bar-tooltip"
                  className="pointer-events-none fixed z-50"
                  style={{ top: below ? anchor.bottom + 10 : anchor.top - 10 }}
                  initial={{
                    opacity: 0,
                    y: below ? -4 : 4,
                    left: anchor.left + tipAt * anchor.width,
                  }}
                  animate={{ opacity: 1, y: 0, left: anchor.left + tipAt * anchor.width }}
                  exit={{ opacity: 0, y: below ? -4 : 4 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : {
                          left: spring.snappy,
                          default: { duration: duration.fast, ease: ease.smooth },
                        }
                  }
                >
                  <div
                    className={cn(
                      "-translate-x-1/2 rounded-md border bg-surface px-2.5 py-1.5 text-xs whitespace-nowrap text-surface-foreground shadow-md",
                      !below && "-translate-y-full",
                    )}
                  >
                    <span className="flex items-center gap-1.5 font-medium">
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: current.color }}
                      />
                      {current.name}
                    </span>
                    <span className="mt-0.5 block text-muted-foreground tabular-nums">
                      {number.format(current.value)} · {percent.format(current.share)}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>,
            document.body,
          )}
      </div>
      {legend !== "none" ? (
        <ul aria-label={label} className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
          {segments.map((segment) => (
            <li
              key={segment.name}
              data-slot="segmented-bar-legend-item"
              onPointerEnter={() => setActive(segment.name)}
              className={cn(
                "flex items-center gap-1.5 transition-opacity duration-(--duration-fast)",
                active && active !== segment.name && "opacity-50",
              )}
            >
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: segment.color }}
              />
              <span>{segment.name}</span>
              <span className="text-muted-foreground tabular-nums">
                {legend === "value" && number.format(segment.value)}
                {legend === "share" && percent.format(segment.share)}
                {legend === "both" &&
                  `${number.format(segment.value)} (${percent.format(segment.share)})`}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <ul aria-label={label} className="sr-only">
          {segments.map((segment) => (
            <li key={segment.name}>
              {segment.name}: {number.format(segment.value)}, {percent.format(segment.share)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export { SegmentedBar, type SegmentedBarItem, type SegmentedBarProps };
