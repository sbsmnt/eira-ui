"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A small chart without axes, to show a trend beside a number, in a table cell or in a card.
 *
 *   <Sparkline data={[12, 18, 14, 22, 27]} label="Orders this week" />
 *   <Sparkline variant="bar" data={profit} tone="auto" className="h-6 w-24" />
 *
 * It fills the width it's given and draws itself when it scrolls into view. New data moves the
 * old line to its new shape. `tone="auto"` is green when the last point is above the first and
 * red when it's below. With `interactive`, pointing at it or using the arrow keys shows each
 * value. Give it a `label`, and screen readers hear that with the first, last, lowest and
 * highest values. Without one it's treated as decoration.
 *
 * For axes, legends or several series, use Chart.
 */

type SparklineProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The points, oldest first. */
  data: number[];
  /** Default "area". */
  variant?: "area" | "line" | "bar";
  /** Rounds the line between points without going past them. */
  smooth?: boolean;
  /** The colour. "auto" is green for a rise and red for a fall. Default "primary". */
  tone?: "primary" | "positive" | "negative" | "muted" | "auto";
  /** Any CSS colour, in place of `tone`. */
  color?: string;
  /** Marks the last point. Default true, for lines and areas. */
  showLast?: boolean;
  /** Marks the lowest and highest points. */
  showExtremes?: boolean;
  /** Draws a dashed line at this value, such as a goal or an average. */
  reference?: number;
  /** The bottom of the scale, so that several sparklines can share one. */
  min?: number;
  /** The top of the scale. */
  max?: number;
  /** What it shows, for screen readers. */
  label?: string;
  /** Shows each point's value on hover and with the arrow keys. */
  interactive?: boolean;
  /** A name for each point, such as its date, shown with its value. */
  pointLabels?: string[];
  format?: Intl.NumberFormatOptions;
  /** Default "en-US". */
  locale?: string;
  /** Holds the drawing back until true. By default it waits to be scrolled into view. */
  ready?: boolean;
};

const WIDTH = 120;
const HEIGHT = 36;
/** Room above and below, so the line and its dots aren't clipped. */
const PAD = 4;

const tones = {
  primary: "text-primary",
  positive: "text-emerald-500",
  negative: "text-destructive",
  muted: "text-muted-foreground",
} as const;

type Point = { x: number; y: number };

const at = (n: number) => n.toFixed(2);

function straightPath(points: Point[]) {
  return points.map((p, index) => `${index ? "L" : "M"}${at(p.x)} ${at(p.y)}`).join(" ");
}

/** A curve that never rises above or falls below the points it joins (monotone cubic). */
function smoothPath(points: Point[]) {
  if (points.length < 3) return straightPath(points);
  const slopes = points.slice(1).map((p, index) => {
    const from = points[index] as Point;
    return (p.y - from.y) / (p.x - from.x);
  });
  const tangents = points.map((_, index) => {
    const before = slopes[index - 1] ?? (slopes[0] as number);
    const after = slopes[index] ?? (slopes.at(-1) as number);
    if (before * after <= 0) return 0;
    return (2 * before * after) / (before + after);
  });
  return points
    .map((p, index) => {
      if (index === 0) return `M${at(p.x)} ${at(p.y)}`;
      const from = points[index - 1] as Point;
      const third = (p.x - from.x) / 3;
      const c1 = from.y + (tangents[index - 1] as number) * third;
      const c2 = p.y - (tangents[index] as number) * third;
      return `C${at(from.x + third)} ${at(c1)} ${at(p.x - third)} ${at(c2)} ${at(p.x)} ${at(p.y)}`;
    })
    .join(" ");
}

/** True once the element has been on screen; true straight away where that can't be told. */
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
      { threshold: 0.4 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return seen;
}

const percent = (value: number, of: number) => `${(value / of) * 100}%`;

function Sparkline({
  data,
  variant = "area",
  smooth = false,
  tone = "primary",
  color,
  showLast = variant !== "bar",
  showExtremes = false,
  reference,
  min: minProp,
  max: maxProp,
  label,
  interactive = false,
  pointLabels,
  format,
  locale = "en-US",
  ready,
  className,
  style,
  onKeyDown,
  onBlur,
  ...props
}: SparklineProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const inView = useSeen(root);
  const seen = ready ?? inView;
  const reduced = Boolean(useReducedMotionConfig());
  const gradient = React.useId();
  const [pointed, setPointed] = React.useState<number | null>(null);

  const number = React.useMemo(() => new Intl.NumberFormat(locale, format), [locale, format]);
  const bars = variant === "bar";
  const count = data.length;
  const low = Math.min(...data);
  const high = Math.max(...data);
  // Bars show size, so they're measured from zero. Lines show change, so they fill the height.
  const extra = [...(reference === undefined ? [] : [reference]), ...(bars ? [0] : [])];
  const bottom = minProp ?? Math.min(low, ...extra);
  const top = maxProp ?? Math.max(high, ...extra);
  const span = top - bottom || 1;
  const pad = bars ? 0 : PAD;
  const yOf = (value: number) =>
    pad + (1 - (Math.min(top, Math.max(bottom, value)) - bottom) / span) * (HEIGHT - pad * 2);
  const points = data.map((value, index) => ({
    // A bar sits in the middle of its share of the width.
    x: bars ? ((index + 0.5) / count) * WIDTH : count === 1 ? WIDTH : (index / (count - 1)) * WIDTH,
    y: yOf(value),
  }));

  const first = data[0] ?? 0;
  const last = data.at(-1) ?? 0;
  const resolved =
    tone === "auto" ? (last > first ? "positive" : last < first ? "negative" : "muted") : tone;

  const summary =
    label &&
    (count === 0
      ? `${label}: no data`
      : `${label}: from ${number.format(first)} to ${number.format(last)}, lowest ${number.format(low)}, highest ${number.format(high)}`);
  const shown = interactive && pointed !== null && pointed < count ? pointed : null;
  const readout = (index: number) =>
    [pointLabels?.[index], number.format(data[index] as number)].filter(Boolean).join(": ");

  const pointAt = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = Math.min(1, Math.max(0, (event.clientX - box.left) / (box.width || 1)));
    setPointed(
      bars ? Math.min(count - 1, Math.floor(share * count)) : Math.round(share * (count - 1)),
    );
  };

  const line = smooth ? smoothPath(points) : straightPath(points);
  const morph = reduced ? { duration: 0 } : { duration: duration.slow, ease: ease.smooth };
  const draw = reduced ? { duration: 0 } : { duration: 1, ease: ease.smooth };
  const marks = new Set<number>();
  if (showLast && count > 0) marks.add(count - 1);
  if (showExtremes && count > 0) marks.add(data.indexOf(low)).add(data.indexOf(high));

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it has a role whenever it's interactive
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: and whenever it has a label
    <div
      ref={root}
      data-slot="sparkline"
      data-variant={variant}
      role={interactive ? "group" : summary ? "img" : undefined}
      aria-label={summary || undefined}
      aria-hidden={!interactive && !summary ? true : undefined}
      tabIndex={interactive && count > 0 ? 0 : undefined}
      className={cn(
        "relative h-9 w-full rounded-sm outline-none",
        interactive &&
          "touch-pan-y focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background",
        !color && tones[resolved],
        className,
      )}
      style={color ? { color, ...style } : style}
      onBlur={(event) => {
        onBlur?.(event);
        setPointed(null);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!interactive || event.defaultPrevented || count === 0) return;
        const from = shown ?? count - 1;
        const to = {
          ArrowLeft: shown === null ? from : from - 1,
          ArrowRight: shown === null ? from : from + 1,
          Home: 0,
          End: count - 1,
        }[event.key];
        if (event.key === "Escape" && shown !== null) setPointed(null);
        if (to === undefined) return;
        event.preventDefault();
        setPointed(Math.min(count - 1, Math.max(0, to)));
      }}
      {...(interactive && {
        onPointerMove: pointAt,
        onPointerDown: pointAt,
        onPointerLeave: () => setPointed(null),
      })}
      {...props}
    >
      {bars
        ? data.map((value, index) => {
            const zero = yOf(Math.max(bottom, Math.min(top, 0)));
            const y = yOf(value);
            const height = Math.max(Math.abs(zero - y), 1);
            return (
              <motion.span
                // biome-ignore lint/suspicious/noArrayIndexKey: a bar is its place in the series
                key={index}
                aria-hidden="true"
                data-negative={value < 0 || undefined}
                className={cn(
                  "absolute rounded-[1px] bg-current transition-opacity duration-(--duration-fast)",
                  value < 0 ? "origin-top opacity-50" : "origin-bottom",
                  shown !== null && (shown === index ? "opacity-100" : "opacity-35"),
                )}
                style={{ left: percent(index + 0.1, count), width: percent(0.8, count) }}
                initial={{
                  scaleY: 0,
                  top: percent(Math.min(y, zero), HEIGHT),
                  height: percent(height, HEIGHT),
                }}
                animate={{
                  scaleY: seen ? 1 : 0,
                  top: percent(Math.min(y, zero), HEIGHT),
                  height: percent(height, HEIGHT),
                }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : {
                        ...morph,
                        scaleY: { ...spring.smooth, delay: (index / count) * duration.slow },
                      }
                }
              />
            );
          })
        : count > 0 && (
            <svg
              viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
              preserveAspectRatio="none"
              aria-hidden="true"
              className="size-full overflow-visible"
            >
              {variant === "area" && (
                <>
                  <defs>
                    <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="currentColor" stopOpacity="0.25" />
                      <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <motion.path
                    fill={`url(#${gradient})`}
                    initial={{ opacity: 0, d: `${line} L${WIDTH} ${HEIGHT} L0 ${HEIGHT} Z` }}
                    animate={{
                      opacity: seen ? 1 : 0,
                      d: `${line} L${WIDTH} ${HEIGHT} L0 ${HEIGHT} Z`,
                    }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { d: morph, opacity: { duration: duration.slow, delay: 0.5 } }
                    }
                  />
                </>
              )}
              <motion.path
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                initial={{ pathLength: 0, d: line }}
                animate={{ pathLength: seen ? 1 : 0, d: line }}
                transition={{ d: morph, pathLength: draw }}
              />
            </svg>
          )}

      {reference !== undefined && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 border-t border-dashed border-muted-foreground/60"
          style={{ top: percent(yOf(reference), HEIGHT) }}
        />
      )}

      {/* The dots sit outside the stretched SVG, so they stay round at any width. */}
      {!bars &&
        [...marks].map((index) => {
          const point = points[index] as Point;
          const position = { left: percent(point.x, WIDTH), top: percent(point.y, HEIGHT) };
          return (
            <motion.span
              key={index}
              aria-hidden="true"
              data-slot="sparkline-dot"
              className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current"
              initial={{ scale: 0, ...position }}
              animate={{ scale: seen ? 1 : 0, ...position }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { ...morph, scale: { ...spring.bouncy, delay: 0.2 + (0.7 * point.x) / WIDTH } }
              }
            />
          );
        })}

      {shown !== null && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0"
          style={{ left: percent((points[shown] as Point).x, WIDTH) }}
        >
          {!bars && (
            <>
              <span className="absolute inset-y-0 w-px -translate-x-1/2 bg-current opacity-30" />
              <span
                className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-current"
                style={{ top: percent((points[shown] as Point).y, HEIGHT) }}
              />
            </>
          )}
          <span
            className="absolute bottom-full mb-1.5 rounded-md bg-foreground px-2 py-1 text-xs font-medium whitespace-nowrap text-background tabular-nums shadow-md"
            // Leans inwards near the ends, so it stays over the chart.
            style={{
              translate: `${percent(-(points[shown] as Point).x, WIDTH)} 0`,
            }}
          >
            {readout(shown)}
          </span>
        </span>
      )}
      {interactive && (
        <span role="status" className="sr-only">
          {shown !== null ? readout(shown) : ""}
        </span>
      )}
    </div>
  );
}

export { Sparkline, type SparklineProps };
