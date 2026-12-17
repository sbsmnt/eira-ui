"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotionConfig,
  useTransform,
} from "motion/react";
import * as React from "react";
import { NumberTicker } from "@/components/ui/number-ticker";
import { cn } from "@/lib/utils";

/**
 * A half-circle meter: an arc fills and a needle swings to the value.
 *
 *   <Gauge label="CPU" value={62} format={{ style: "unit", unit: "percent" }} />
 *   <Gauge
 *     label="Response time"
 *     value={340}
 *     max={1000}
 *     zones={[{ upTo: 300, tone: "good" }, { upTo: 700, tone: "warn" }, { upTo: 1000, tone: "bad" }]}
 *   />
 *
 * `zones` colour stretches of the track, and the fill takes the colour of the zone the value
 * is in. It fills when it first scrolls into view, then swings from value to value. Screen
 * readers get a meter with the formatted value and the zone's name.
 */

type GaugeTone = "good" | "warn" | "bad" | "neutral";

type GaugeProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  value: number;
  min?: number;
  max?: number;
  /** Names the gauge, shown under the value. */
  label: string;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** Coloured stretches of the track, in order, each up to a value. */
  zones?: { upTo: number; tone: GaugeTone; name?: string }[];
  /** Hide the min and max under the ends of the arc. */
  hideRange?: boolean;
};

const tones: Record<GaugeTone, string> = {
  good: "text-emerald-500",
  warn: "text-amber-500",
  bad: "text-destructive",
  neutral: "text-primary",
};

const toneNames: Record<GaugeTone, string> = {
  good: "Good",
  warn: "Warning",
  bad: "Critical",
  neutral: "",
};

const cx = 100;
const cy = 100;
const radius = 80;

/** A point on the arc, from 0 (left end) to 1 (right end). */
function at(fraction: number) {
  const angle = Math.PI * (1 - fraction);
  return { x: cx + radius * Math.cos(angle), y: cy - radius * Math.sin(angle) };
}

/** The arc between two fractions. */
function arc(from: number, to: number) {
  const start = at(from);
  const end = at(to);
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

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

function Gauge({
  value,
  min = 0,
  max = 100,
  label,
  format,
  locale,
  zones,
  hideRange,
  className,
  ...props
}: GaugeProps) {
  const reduced = useReducedMotionConfig();
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const span = max - min || 1;
  const clamped = Math.min(max, Math.max(min, value));
  const fraction = (clamped - min) / span;
  const shown = seen ? fraction : 0;
  const zone = zones?.find((each) => clamped <= each.upTo) ?? zones?.[zones.length - 1];
  const tone = zone?.tone ?? "neutral";
  const formatter = new Intl.NumberFormat(locale, format);
  const zoneName = zone ? (zone.name ?? toneNames[zone.tone]) : "";

  // One value drives both the fill and the needle, so they always agree.
  const progress = useMotionValue(0);
  const fill = useTransform(progress, (value) => (value > 0.002 ? arc(0, Math.min(1, value)) : ""));
  // The needle is drawn at its angle rather than rotated, so no transform origin can move it.
  const needle = useTransform(progress, (value) => {
    const angle = Math.PI * (1 - Math.min(1, Math.max(0, value)));
    const tip = { x: cx + 62 * Math.cos(angle), y: cy - 62 * Math.sin(angle) };
    const side = { x: 3.5 * Math.sin(angle), y: 3.5 * Math.cos(angle) };
    const point = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;
    return `M ${point(cx + side.x, cy + side.y)} L ${point(tip.x, tip.y)} L ${point(cx - side.x, cy - side.y)} Z`;
  });
  React.useEffect(() => {
    const controls = animate(
      progress,
      shown,
      reduced ? { duration: 0 } : { type: "spring", stiffness: 70, damping: 14, mass: 1 },
    );
    return () => controls.stop();
  }, [progress, shown, reduced]);

  // Stretches of the track, from each zone's start to its end.
  let start = 0;
  const stretches = (zones ?? []).map((each) => {
    const end = Math.min(1, Math.max(0, (each.upTo - min) / span));
    const piece = { from: start, to: end, tone: each.tone };
    start = end;
    return piece;
  });

  return (
    // biome-ignore lint/a11y/useSemanticElements: <meter> can't hold the drawn arc and needle
    <div
      ref={ref}
      role="meter"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={clamped}
      aria-valuetext={`${formatter.format(value)}${zoneName ? `, ${zoneName}` : ""}`}
      data-slot="gauge"
      data-tone={tone}
      className={cn("relative inline-grid w-full max-w-60 justify-items-center", className)}
      {...props}
    >
      <svg viewBox="0 0 200 110" aria-hidden="true" className="w-full overflow-visible" fill="none">
        <path d={arc(0, 1)} className="stroke-muted" strokeWidth={14} strokeLinecap="round" />
        {stretches.map((piece) => (
          <path
            key={`${piece.from}-${piece.to}`}
            d={arc(piece.from, piece.to)}
            className={cn(tones[piece.tone], "opacity-25")}
            stroke="currentColor"
            strokeWidth={14}
          />
        ))}
        <motion.path
          d={fill}
          className={cn(tones[tone], "transition-colors duration-(--duration-slow)")}
          stroke="currentColor"
          strokeWidth={14}
          strokeLinecap="round"
        />
        {/* The needle points left at 0 and turns clockwise to the value. */}
        <motion.path d={needle} className="fill-foreground" />
        <circle cx={cx} cy={cy} r={7} className="fill-foreground" />
        <circle cx={cx} cy={cy} r={2.5} className="fill-background" />
      </svg>
      {/* The value under the hub, with the range under the ends of the arc. */}
      <div aria-hidden="true" className="mt-1.5 grid w-full grid-cols-[1fr_auto_1fr] items-start">
        <span className="pl-[2%] text-[0.6875rem] text-muted-foreground tabular-nums">
          {!hideRange && formatter.format(min)}
        </span>
        <span className="grid justify-items-center gap-0.5">
          <NumberTicker
            value={seen ? value : min}
            format={format}
            locale={locale}
            className="text-2xl font-semibold tracking-tight"
          />
          <span className="text-xs text-muted-foreground">{label}</span>
        </span>
        <span className="pr-[2%] text-right text-[0.6875rem] text-muted-foreground tabular-nums">
          {!hideRange && formatter.format(max)}
        </span>
      </div>
    </div>
  );
}

export type { GaugeProps, GaugeTone };
export { Gauge };
