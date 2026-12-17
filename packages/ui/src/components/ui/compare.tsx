"use client";

import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotionConfig,
  useTransform,
} from "motion/react";
import * as React from "react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Two versions of the same thing, one over the other, with a handle that wipes between them.
 *
 *   <Compare
 *     label="Photo edit"
 *     before={<img src="/raw.jpg" alt="Original photo" />}
 *     after={<img src="/edited.jpg" alt="Edited photo" />}
 *   />
 *
 * Drag anywhere in it to move the line; a click springs the line to that spot. The handle is a
 * slider for the keyboard and screen readers: arrow keys move it 1% (10% with Shift), Home and
 * End go to either edge. With `hover`, the line follows the pointer without a press. Labels in
 * the corners say which side is which, and fade away when the line covers them.
 */

type CompareProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & {
  /** What's shown at the start (left, or top). */
  before: React.ReactNode;
  /** What's shown at the end (right, or bottom). */
  after: React.ReactNode;
  /** Names the slider for screen readers. */
  label: string;
  /** How much of `before` shows, 0–100. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  orientation?: "horizontal" | "vertical";
  /** Moves the line with the pointer, no press needed. */
  hover?: boolean;
  /** Corner labels. Pass null to hide one. Default "Before" and "After". */
  beforeLabel?: React.ReactNode;
  afterLabel?: React.ReactNode;
};

const clamp = (value: number) => Math.min(100, Math.max(0, value));

function Compare({
  before,
  after,
  label,
  value: valueProp,
  defaultValue = 50,
  onValueChange,
  orientation = "horizontal",
  hover = false,
  beforeLabel = "Before",
  afterLabel = "After",
  className,
  ...props
}: CompareProps) {
  const reduced = Boolean(useReducedMotionConfig());
  const vertical = orientation === "vertical";
  const [own, setOwn] = React.useState(clamp(defaultValue));
  const value = clamp(valueProp ?? own);

  // The line's place on screen, which springs or follows the pointer; `value` is where it's
  // headed. They part only while a spring is running.
  const shown = useMotionValue(value);
  const following = React.useRef(false);
  React.useEffect(() => {
    if (following.current || reduced) {
      shown.jump(value);
      return;
    }
    const controls = animate(shown, value, spring.smooth);
    return () => controls.stop();
  }, [value, reduced, shown]);

  const commit = (next: number, { follow = false } = {}) => {
    const rounded = Math.round(clamp(next) * 10) / 10;
    following.current = follow;
    if (rounded === value) {
      if (follow) shown.jump(rounded);
      return;
    }
    if (valueProp === undefined) setOwn(rounded);
    onValueChange?.(rounded);
  };

  const root = React.useRef<HTMLDivElement>(null);
  const fromPointer = (event: React.PointerEvent) => {
    const rect = root.current?.getBoundingClientRect();
    if (!rect || (vertical ? rect.height : rect.width) === 0) return value;
    return vertical
      ? ((event.clientY - rect.top) / rect.height) * 100
      : ((event.clientX - rect.left) / rect.width) * 100;
  };
  const [dragging, setDragging] = React.useState(false);

  // `before` shows up to the line; `after` fills the rest.
  const clip = useTransform(shown, (at) =>
    vertical ? `inset(0 0 ${100 - at}% 0)` : `inset(0 ${100 - at}% 0 0)`,
  );
  const position = useTransform(shown, (at) => `${at}%`);
  // A label fades as the line nears its corner, so it never sits on the wrong side.
  const beforeOpacity = useTransform(shown, [8, 22], [0, 1]);
  const afterOpacity = useTransform(shown, [78, 92], [1, 0]);
  const [nowText, setNowText] = React.useState(value);
  useMotionValueEvent(shown, "change", (at) => setNowText(Math.round(at)));

  const handleKey = (event: React.KeyboardEvent) => {
    const step = event.shiftKey ? 10 : 1;
    const moves: Record<string, number> = {
      ArrowLeft: value - step,
      ArrowDown: vertical ? value + step : value - step,
      ArrowRight: value + step,
      ArrowUp: vertical ? value - step : value + step,
      PageDown: value - 10,
      PageUp: value + 10,
      Home: 0,
      End: 100,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    commit(next);
  };

  return (
    <div
      ref={root}
      data-slot="compare"
      data-orientation={orientation}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        // Keeps the browser from moving focus off the handle once this press is done.
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
        // A press springs the line over; dragging from there follows the pointer.
        commit(fromPointer(event));
        event.currentTarget.querySelector<HTMLElement>('[role="slider"]')?.focus({
          preventScroll: true,
        });
      }}
      onPointerMove={(event) => {
        if (dragging || (hover && event.pointerType === "mouse")) {
          commit(fromPointer(event), { follow: true });
        }
      }}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
      className={cn(
        "relative isolate touch-none overflow-hidden rounded-lg border bg-muted select-none",
        "[&_img]:pointer-events-none [&_img]:block [&_img]:size-full [&_img]:object-cover",
        vertical ? "cursor-row-resize" : "cursor-col-resize",
        className,
      )}
      {...props}
    >
      <div data-slot="compare-after" className="size-full">
        {after}
      </div>
      <motion.div
        data-slot="compare-before"
        className="absolute inset-0"
        style={{ clipPath: clip }}
      >
        {before}
      </motion.div>

      {beforeLabel !== null && (
        <motion.span
          aria-hidden="true"
          style={{ opacity: beforeOpacity }}
          className={cn(
            "pointer-events-none absolute top-3 left-3 rounded-md bg-black/55 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm",
          )}
        >
          {beforeLabel}
        </motion.span>
      )}
      {afterLabel !== null && (
        <motion.span
          aria-hidden="true"
          style={{ opacity: afterOpacity }}
          className={cn(
            "pointer-events-none absolute rounded-md bg-black/55 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm",
            vertical ? "bottom-3 left-3" : "top-3 right-3",
          )}
        >
          {afterLabel}
        </motion.span>
      )}

      {/* The line, with the handle in its middle. */}
      <motion.div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.15)]",
          vertical ? "inset-x-0 h-0.5 -translate-y-1/2" : "inset-y-0 w-0.5 -translate-x-1/2",
        )}
        style={vertical ? { top: position } : { left: position }}
      />
      <motion.div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-orientation={orientation}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={nowText}
        aria-valuetext={`${nowText}% before`}
        onKeyDown={handleKey}
        animate={{ scale: dragging && !reduced ? 1.12 : 1 }}
        transition={spring.snappy}
        className={cn(
          "absolute grid size-9 place-items-center rounded-full bg-white text-neutral-900 shadow-md outline-none",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          vertical
            ? "left-1/2 -translate-x-1/2 -translate-y-1/2"
            : "top-1/2 -translate-x-1/2 -translate-y-1/2",
        )}
        style={vertical ? { top: position } : { left: position }}
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={cn("size-4", vertical && "rotate-90")}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m9 7-5 5 5 5" />
          <path d="m15 7 5 5-5 5" />
        </svg>
      </motion.div>
    </div>
  );
}

export type { CompareProps };
export { Compare };
