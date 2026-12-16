"use client";

import { motion, useAnimate, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A score out of a few stars, to give or to show.
 *
 *   <Rating label="Rate this recipe" defaultValue={4} onValueChange={save} />
 *   <Rating label="Average rating" value={4.5} step={0.5} readOnly />
 *
 * Hovering previews the score; picking one pops the stars up to it, one after another.
 * With `step={0.5}`, the left half of a star gives a half. It's a slider for the keyboard and
 * screen readers: arrow keys change it by a step, Home clears it and End fills it. Clicking
 * the current score again clears it, unless `allowClear` is false. Read-only, it's an image
 * with the score as its name. Pass `name` to send the score with a form.
 */

type RatingProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & {
  /** Names the rating for screen readers. */
  label: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** How many stars. Default 5. */
  max?: number;
  /** 1 for whole stars, 0.5 for halves. Default 1. */
  step?: 1 | 0.5;
  readOnly?: boolean;
  disabled?: boolean;
  /** Clicking the current score clears it. Default true. */
  allowClear?: boolean;
  size?: "sm" | "md" | "lg";
  /** Replaces the star, such as a heart. Filled with the current colour. */
  icon?: React.ReactNode;
  /** Describes a score for screen readers. Default "3 out of 5 stars". */
  valueText?: (value: number, max: number) => string;
  /** Sends the score with a form. */
  name?: string;
};

const sizes = { sm: "size-4", md: "size-5", lg: "size-7" } as const;

function Star() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="round"
    >
      <path d="M11.48 3.5a.56.56 0 0 1 1.04 0l2.13 5.11a.56.56 0 0 0 .48.35l5.52.44c.5.04.7.66.32.99l-4.2 3.6a.56.56 0 0 0-.18.56l1.28 5.39a.56.56 0 0 1-.84.61l-4.73-2.89a.56.56 0 0 0-.59 0l-4.72 2.89a.56.56 0 0 1-.84-.61l1.28-5.39a.56.56 0 0 0-.18-.56l-4.2-3.6a.56.56 0 0 1 .32-.99l5.52-.44a.56.56 0 0 0 .47-.35l2.12-5.11Z" />
    </svg>
  );
}

function defaultValueText(value: number, max: number) {
  return `${value} out of ${max} star${max === 1 ? "" : "s"}`;
}

function Rating({
  label,
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  max = 5,
  step = 1,
  readOnly = false,
  disabled = false,
  allowClear = true,
  size = "md",
  icon,
  valueText = defaultValueText,
  name,
  className,
  ...props
}: RatingProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  const [hover, setHover] = React.useState<number | null>(null);
  const [scope, animate] = useAnimate();
  const reduced = useReducedMotionConfig();
  const interactive = !readOnly && !disabled;
  const shown = interactive && hover !== null ? hover : value;

  const commit = (next: number) => {
    const clamped = Math.max(0, Math.min(max, Math.round(next / step) * step));
    if (clamped === value) return;
    if (valueProp === undefined) setUncontrolled(clamped);
    onValueChange?.(clamped);
    // Pop the stars up to the new score, one after another.
    if (!reduced && clamped > 0 && scope.current) {
      const stars = [
        ...(scope.current as HTMLElement).querySelectorAll<HTMLElement>("[data-star]"),
      ].slice(0, Math.ceil(clamped));
      stars.forEach((star, index) => {
        animate(
          star,
          { scale: [1, 1.3, 0.95, 1] },
          { duration: 0.42, times: [0, 0.35, 0.7, 1], ease: "easeOut", delay: index * 0.04 },
        );
      });
    }
  };

  // Which score a pointer at this spot of a star would give.
  const scoreAt = (event: React.PointerEvent | React.MouseEvent, index: number) => {
    if (step === 1) return index + 1;
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const rtl = getComputedStyle(event.currentTarget as HTMLElement).direction === "rtl";
    const fraction = (event.clientX - box.left) / box.width;
    const firstHalf = rtl ? fraction > 0.5 : fraction < 0.5;
    return index + (firstHalf ? 0.5 : 1);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const keys: Record<string, number> = {
      ArrowRight: value + step,
      ArrowUp: value + step,
      ArrowLeft: value - step,
      ArrowDown: value - step,
      Home: 0,
      End: max,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    commit(next);
  };

  const text = valueText(value, max);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it's a slider, or an image when read-only
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: see above; both take a name
    <div
      ref={scope}
      data-slot="rating"
      data-disabled={disabled || undefined}
      role={readOnly ? "img" : "slider"}
      tabIndex={interactive ? 0 : undefined}
      aria-label={readOnly ? `${label}: ${text}` : label}
      aria-valuemin={readOnly ? undefined : 0}
      aria-valuemax={readOnly ? undefined : max}
      aria-valuenow={readOnly ? undefined : value}
      aria-valuetext={readOnly ? undefined : text}
      aria-disabled={disabled || undefined}
      onKeyDown={interactive ? onKeyDown : undefined}
      onPointerLeave={() => setHover(null)}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md outline-none",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        disabled && "opacity-50",
        className,
      )}
      {...props}
    >
      {Array.from({ length: max }, (_, index) => {
        const fill = Math.max(0, Math.min(1, shown - index));
        const previewing = interactive && hover !== null;
        return (
          <motion.span
            // biome-ignore lint/suspicious/noArrayIndexKey: stars are positional
            key={index}
            data-star=""
            aria-hidden="true"
            onPointerMove={interactive ? (event) => setHover(scoreAt(event, index)) : undefined}
            onClick={
              interactive
                ? (event) => {
                    const next = scoreAt(event, index);
                    setHover(null);
                    commit(allowClear && next === value ? 0 : next);
                  }
                : undefined
            }
            whileHover={interactive && !reduced ? { scale: 1.12 } : undefined}
            whileTap={interactive && !reduced ? { scale: 0.9 } : undefined}
            transition={spring.snappy}
            className={cn(
              "relative grid shrink-0 [&_svg]:size-full",
              sizes[size],
              interactive ? "cursor-pointer" : disabled ? "cursor-not-allowed" : "",
            )}
          >
            {/* The empty star, with the filled one clipped over it to the score. */}
            <span className="col-start-1 row-start-1 text-foreground/15">{icon ?? <Star />}</span>
            <span
              className={cn(
                "col-start-1 row-start-1 overflow-hidden transition-[clip-path] duration-(--duration-fast)",
                // Set --rating to recolour the stars.
                "text-[var(--rating,var(--color-amber-400))]",
                previewing && "opacity-70",
              )}
              style={{ clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)` }}
            >
              {icon ?? <Star />}
            </span>
          </motion.span>
        );
      })}
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  );
}

export { Rating, type RatingProps };
