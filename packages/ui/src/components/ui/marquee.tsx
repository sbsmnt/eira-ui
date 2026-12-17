"use client";

import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotionConfig,
  useTransform,
} from "motion/react";
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A row of content that scrolls past on a loop, such as logos or quotes.
 *
 *   <Marquee label="Teams using Eira">
 *     <Logo name="Northwind" />
 *     <Logo name="Lumen" />
 *   </Marquee>
 *
 * The children are repeated as often as it takes to fill the row, so the loop never shows a
 * gap. Hovering or focusing inside eases it to a stop, and letting go eases it back up to
 * speed, so links in it can be read and clicked. Screen readers and the keyboard get one copy;
 * the repeats are hidden from them. With reduced motion it doesn't move: the row scrolls by
 * hand instead. `paused` stops it from outside, for a pause button.
 */

type MarqueeProps = Omit<React.ComponentProps<"div">, "children"> & {
  children: React.ReactNode;
  /** Names the region for screen readers. */
  label: string;
  /** Which way the content travels. Default "left". */
  direction?: "left" | "right" | "up" | "down";
  /** Pixels a second. Default 40. */
  speed?: number;
  /** Eases to a stop while the pointer is over it or focus is inside. Default true. */
  pauseOnHover?: boolean;
  /** Stops it, for a pause button of your own. */
  paused?: boolean;
  /** Fades the content out at both ends. Default true. */
  fade?: boolean;
  /** Space between items, and between the copies, as a CSS length. Default "1.5rem". */
  gap?: string;
};

function Marquee({
  children,
  label,
  direction = "left",
  speed = 40,
  pauseOnHover = true,
  paused = false,
  fade = true,
  gap = "1.5rem",
  className,
  style,
  ...props
}: MarqueeProps) {
  const reduced = Boolean(useReducedMotionConfig());
  const vertical = direction === "up" || direction === "down";
  const forward = direction === "left" || direction === "up";

  const viewport = React.useRef<HTMLDivElement>(null);
  const first = React.useRef<HTMLDivElement>(null);
  // The length of one copy plus the gap after it: one full turn of the loop.
  const [loop, setLoop] = React.useState(0);
  const [copies, setCopies] = React.useState(2);

  React.useLayoutEffect(() => {
    const view = viewport.current;
    const copy = first.current;
    if (!view || !copy) return;
    const measure = () => {
      const size = vertical ? copy.offsetHeight : copy.offsetWidth;
      const room = vertical ? view.clientHeight : view.clientWidth;
      const track = getComputedStyle(copy.parentElement ?? copy);
      const step = size + (Number.parseFloat(vertical ? track.rowGap : track.columnGap) || 0);
      setLoop(step);
      // Enough copies to cover the row while one slides out of view.
      setCopies(step > 0 ? Math.min(Math.max(2, Math.ceil(room / step) + 1), 50) : 2);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(view);
    observer.observe(copy);
    return () => observer.disconnect();
  }, [vertical]);

  const [hovering, setHovering] = React.useState(false);
  const stopped = paused || (pauseOnHover && hovering);

  // The offset runs from 0 to the loop length and wraps, so it can run forever. Speed eases
  // between full and stopped instead of jumping.
  const offset = useMotionValue(0);
  const rate = React.useRef(1);
  useAnimationFrame((_, delta) => {
    if (reduced || loop <= 0) return;
    const target = stopped ? 0 : 1;
    // About a third of a second to stop or get going, whatever the frame rate.
    rate.current += (target - rate.current) * Math.min(1, delta / 120);
    if (Math.abs(target - rate.current) < 0.001) rate.current = target;
    if (rate.current === 0) return;
    const next = offset.get() + (speed * rate.current * delta) / 1000;
    offset.set(next % loop);
  });
  const shift = useTransform(offset, (value) => (forward ? -value : value - loop));

  const mask = vertical
    ? "linear-gradient(to bottom, transparent, black 12%, black 88%, transparent)"
    : "linear-gradient(to right, transparent, black 12%, black 88%, transparent)";

  return (
    <section
      data-slot="marquee"
      data-state={reduced ? "static" : stopped ? "paused" : "running"}
      aria-label={label}
      onPointerEnter={() => setHovering(true)}
      onPointerLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHovering(false);
      }}
      className={cn(
        // The row takes its width from where it's placed, never from its content, which
        // grows with every copy.
        "relative min-w-0",
        !vertical && "[contain:inline-size]",
        className,
      )}
      style={style}
      {...props}
    >
      <div
        ref={viewport}
        className={cn(
          vertical ? "h-full overflow-hidden" : "overflow-hidden",
          // With reduced motion, the row is scrolled by hand instead.
          reduced && (vertical ? "overflow-y-auto" : "overflow-x-auto"),
          reduced && "[scrollbar-color:var(--color-border)_transparent]",
        )}
        style={fade && !reduced ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
      >
        <motion.div
          className={cn("flex w-max", vertical && "h-max w-full flex-col")}
          style={{ gap, ...(reduced ? {} : vertical ? { y: shift } : { x: shift }) }}
        >
          {Array.from({ length: reduced ? 1 : copies }, (_, index) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: the copies are identical and positional
              key={index}
              ref={index === 0 ? first : undefined}
              aria-hidden={index > 0 || undefined}
              inert={index > 0 || undefined}
              className={cn("flex shrink-0 items-center", vertical && "flex-col")}
              style={{ gap }}
            >
              {children}
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

export type { MarqueeProps };
export { Marquee };
