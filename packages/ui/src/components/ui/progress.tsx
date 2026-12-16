"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { motion, useReducedMotion } from "motion/react";
import type * as React from "react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * How far a task has got: an upload, a setup, a quota.
 *
 *   <Progress value={42} aria-label="Uploading report.pdf" />
 *   <Progress aria-label="Loading" />              // indeterminate: no value yet
 *   <ProgressCircle value={75} showValue aria-label="Storage used" />
 *
 * The bar glides to each new value with a spring rather than jumping. Without a value it is
 * indeterminate: a segment sweeps across (or, under reduced motion, the track pulses gently).
 */

type ProgressBaseProps = {
  /** From 0 to `max`. Leave it out (or pass null) while the amount isn't known yet. */
  value?: number | null;
  max?: number;
  /** Reads the value out, e.g. "3 of 10 files". Defaults to a percentage. */
  getValueLabel?: (value: number, max: number) => string;
};

function clamp(value: number, max: number) {
  return Math.min(Math.max(value, 0), max);
}

function progressAria({ value, max = 100, getValueLabel }: ProgressBaseProps) {
  const known = typeof value === "number" && Number.isFinite(value);
  const current = known ? clamp(value, max) : undefined;
  return {
    known,
    current,
    fraction: current === undefined ? 0 : current / max,
    props: {
      role: "progressbar",
      "aria-valuemin": 0,
      "aria-valuemax": max,
      "aria-valuenow": current,
      "aria-valuetext":
        current === undefined
          ? undefined
          : (getValueLabel?.(current, max) ?? `${Math.round((current / max) * 100)}%`),
      "data-state":
        current === undefined ? "indeterminate" : current >= max ? "complete" : "loading",
    } as const,
  };
}

const progressVariants = cva("relative w-full overflow-hidden rounded-full bg-muted", {
  variants: {
    size: {
      sm: "h-1",
      md: "h-2",
      lg: "h-3",
    },
  },
  defaultVariants: { size: "md" },
});

type ProgressProps = Omit<React.ComponentProps<"div">, "children"> &
  VariantProps<typeof progressVariants> &
  ProgressBaseProps & {
    /** Colours of the filled part. */
    indicatorClassName?: string;
  };

function Progress({
  className,
  indicatorClassName,
  size,
  value,
  max = 100,
  getValueLabel,
  ...props
}: ProgressProps) {
  const reduceMotion = useReducedMotion();
  const { known, fraction, props: aria } = progressAria({ value, max, getValueLabel });

  return (
    <div
      data-slot="progress"
      {...aria}
      className={cn(progressVariants({ size }), className)}
      {...props}
    >
      {known ? (
        <motion.div
          data-slot="progress-indicator"
          className={cn("size-full rounded-full bg-primary", indicatorClassName)}
          initial={false}
          animate={{ x: `${(fraction - 1) * 100}%` }}
          transition={spring.smooth}
        />
      ) : reduceMotion ? (
        <motion.div
          data-slot="progress-indicator"
          className={cn("size-full rounded-full bg-primary/40", indicatorClassName)}
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        />
      ) : (
        <motion.div
          data-slot="progress-indicator"
          className={cn("absolute inset-y-0 w-2/5 rounded-full bg-primary", indicatorClassName)}
          initial={{ left: "-40%" }}
          animate={{ left: "100%" }}
          transition={{ duration: 1.3, repeat: Infinity, ease: [0.65, 0, 0.35, 1] }}
        />
      )}
    </div>
  );
}

type ProgressCircleProps = Omit<React.ComponentProps<"div">, "children"> &
  ProgressBaseProps & {
    /** Diameter in pixels. */
    size?: number;
    /** Ring thickness in pixels. */
    strokeWidth?: number;
    /** Shows the percentage (or `getValueLabel`'s text) in the middle. */
    showValue?: boolean;
    /** Anything in the middle instead of the value, e.g. an icon. */
    children?: React.ReactNode;
    /** Colours of the filled ring, e.g. `text-destructive`. */
    indicatorClassName?: string;
  };

/** A ring that fills as the task goes on. Same props as Progress, plus a size. */
function ProgressCircle({
  className,
  indicatorClassName,
  size = 40,
  strokeWidth = 4,
  value,
  max = 100,
  getValueLabel,
  showValue = false,
  children,
  ...props
}: ProgressCircleProps) {
  const reduceMotion = useReducedMotion();
  const { known, fraction, props: aria } = progressAria({ value, max, getValueLabel });
  const radius = (size - strokeWidth) / 2;
  const centre = size / 2;
  const label = known && showValue ? aria["aria-valuetext"] : null;

  return (
    <div
      data-slot="progress-circle"
      {...aria}
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
      {...props}
    >
      <motion.svg
        aria-hidden="true"
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 -rotate-90"
        animate={known || reduceMotion ? undefined : { rotate: [-90, 270] }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
      >
        <circle
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-muted"
        />
        <motion.circle
          data-slot="progress-indicator"
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className={cn("text-primary", indicatorClassName)}
          initial={false}
          // At 0 the round cap would still draw a dot, so the ring hides instead.
          animate={{
            pathLength: known ? Math.max(fraction, 0.001) : 0.28,
            opacity: known && fraction === 0 ? 0 : 1,
          }}
          transition={spring.smooth}
        />
      </motion.svg>
      {(children ?? label) && (
        <span className="relative text-[0.6875rem] font-medium tabular-nums">
          {children ?? label}
        </span>
      )}
    </div>
  );
}

export { Progress, ProgressCircle, type ProgressCircleProps, type ProgressProps, progressVariants };
