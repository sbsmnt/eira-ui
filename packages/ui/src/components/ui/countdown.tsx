"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Counts down to something: a launch, an offer's end, a first night.
 *
 *   <Countdown to="2027-03-01T18:00:00Z" onEnd={openDoors}>
 *     We're open
 *   </Countdown>
 *
 * It comes as flip cards, rolling digits, rings or plain text. What's inside takes its place once
 * the time comes; leave it out and it stays at zero. Give the time with its zone, like the Z
 * above, or everyone counts down to that hour where they are.
 *
 * Screen readers get one sentence that changes by the minute, not a number every second. The
 * server can't know the time in the browser, so it starts as dashes. `useCountdown` gives you
 * the numbers for a look of your own.
 */

const sizes = { days: 86_400, hours: 3_600, minutes: 60, seconds: 1 } as const;
type CountdownUnit = keyof typeof sizes;
const allUnits: CountdownUnit[] = ["days", "hours", "minutes", "seconds"];

type CountdownTime = string | number | Date;

type CountdownState = {
  /** How many of each, or null until it's in the browser. The first unit holds all it can. */
  parts: { unit: CountdownUnit; value: number | null }[];
  /** Whole seconds left, or null until it's in the browser. */
  left: number | null;
  ended: boolean;
};

/** Splits seconds over units, the largest first. Rounds up, so it only says 0 once it's over. */
function splitTime(seconds: number, units: CountdownUnit[] = allUnits) {
  const used = allUnits.filter((unit) => units.includes(unit));
  const smallest = sizes[used[used.length - 1] ?? "seconds"];
  let rest = Math.ceil(Math.max(0, seconds) / smallest) * smallest;
  return used.map((unit) => {
    const value = Math.floor(rest / sizes[unit]);
    rest -= value * sizes[unit];
    return { unit, value };
  });
}

/** The numbers behind a Countdown, for drawing your own. */
function useCountdown(
  to: CountdownTime,
  {
    units = allUnits,
    onEnd,
  }: {
    units?: CountdownUnit[];
    /** Runs when the time comes while someone is watching, not if it had already passed. */
    onEnd?: () => void;
  } = {},
): CountdownState {
  const end = new Date(to).getTime();
  const [left, setLeft] = React.useState<number | null>(null);
  const ended = React.useRef(onEnd);
  React.useEffect(() => {
    ended.current = onEnd;
  });

  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let waited = false;
    const tick = () => {
      // A date that can't be read counts as over, rather than NaN.
      const ms = Number.isNaN(end) ? 0 : end - Date.now();
      setLeft(Math.max(0, Math.ceil(ms / 1000)));
      if (ms > 0) {
        waited = true;
        // On the next whole second, so it never skips one.
        timer = setTimeout(tick, ms % 1000 || 1000);
      } else if (waited) {
        ended.current?.();
      }
    };
    tick();
    return () => clearTimeout(timer);
  }, [end]);

  const parts =
    left === null
      ? splitTime(0, units).map(({ unit }) => ({ unit, value: null }))
      : splitTime(left, units);
  return { parts, left, ended: left === 0 };
}

type CountdownProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** When it ends: a date, a timestamp, or text such as "2027-03-01T18:00:00Z". */
  to: CountdownTime;
  /** Default "flip". */
  variant?: "flip" | "roll" | "rings" | "text";
  size?: "sm" | "md" | "lg";
  /** Which to show. The first holds what the missing ones would: 50 hours without days. */
  units?: CountdownUnit[];
  /** Leaves out days, then hours and so on, once there are none left. */
  trim?: boolean;
  /** For "rings": when the wait began, so the first ring can show how much of it is gone. */
  from?: CountdownTime;
  /** Names for the units, and how numbers are written. Default "en". */
  locale?: string;
  /** What it counts down to, for screen readers, such as "Doors open in". */
  label?: string;
  /** Runs when the time comes while someone is watching, not if it had already passed. */
  onEnd?: () => void;
  /** Takes its place once it's over. */
  children?: React.ReactNode;
};

/** In rem. */
const textSizes = { sm: 1.5, md: 2.25, lg: 3.75 } as const;

function Countdown({
  to,
  variant = "flip",
  size = "md",
  units = allUnits,
  trim = false,
  from,
  locale = "en",
  label = "Time left",
  onEnd,
  children,
  className,
  ...props
}: CountdownProps) {
  const reduced = Boolean(useReducedMotionConfig());
  const { parts, left, ended } = useCountdown(to, { units, onEnd });

  const first = trim ? parts.findIndex(({ value }) => value !== 0) : 0;
  const shown = parts.slice(first === -1 ? parts.length - 1 : first);
  const over = ended && children != null;

  const spoken = React.useMemo(() => {
    if (left === null) return "";
    // Nothing smaller than a minute, until that's all there is.
    const said = left >= 60 ? splitTime(Math.floor(left / 60) * 60).slice(0, 3) : [];
    const words = said
      .filter(({ value }) => value > 0)
      .map(({ unit, value }) => withUnit(value, unit, locale).text);
    return words.length > 0
      ? new Intl.ListFormat(locale, { type: "unit" }).format(words)
      : withUnit(left > 0 ? 1 : 0, "minutes", locale).text;
  }, [left, locale]);

  const start = from === undefined ? Number.NaN : new Date(from).getTime();
  const whole = (new Date(to).getTime() - start) / 1000;

  return (
    <div
      data-slot="countdown"
      data-variant={variant}
      data-ended={ended || undefined}
      // The last ten seconds.
      data-ending={(left !== null && left > 0 && left <= 10) || undefined}
      className={cn("group/countdown inline-grid max-w-full justify-items-center", className)}
      {...props}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {over ? (
          <motion.div
            key="over"
            role="status"
            initial={{ opacity: 0, scale: reduced ? 1 : 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            // Once the numbers are out of the way.
            transition={{ ...spring.bouncy, delay: duration.base }}
          >
            {children}
          </motion.div>
        ) : (
          <motion.div
            key="count"
            role="timer"
            exit={{ opacity: 0, scale: reduced ? 1 : 0.95 }}
            transition={{ duration: duration.base, ease: ease.smooth }}
            className="max-w-full"
          >
            <span className="sr-only">{spoken && `${label}: ${spoken}`}</span>
            <div
              aria-hidden="true"
              // Smaller on a phone, where the units should still fit on one line.
              style={{
                fontSize: `min(${textSizes[size]}rem, ${(variant === "rings" ? 22 : 30) / shown.length}vw)`,
              }}
              className={cn(
                "flex flex-wrap justify-center tabular-nums",
                variant === "text" ? "gap-x-[0.35em]" : "gap-[0.4em]",
              )}
            >
              {shown.map(({ unit, value }, index) => {
                const { name, short } = withUnit(value ?? 0, unit, locale);
                const digits = value === null ? "––" : String(value).padStart(2, "0");
                if (variant === "text") {
                  return (
                    <span key={unit} className="inline-flex items-baseline font-semibold">
                      <Digits digits={value === null ? "–" : String(value)} reduced={reduced} />
                      <span className="text-[0.6em] font-normal text-muted-foreground">
                        {short}
                      </span>
                    </span>
                  );
                }
                if (variant === "rings") {
                  // Days have no natural whole, so they're a share of the wait.
                  const share =
                    value === null
                      ? 0
                      : index > 0 && unit !== "days"
                        ? value / (unit === "hours" ? 24 : 60)
                        : whole > 0
                          ? Math.min(1, (left ?? 0) / whole)
                          : value > 0
                            ? 1
                            : 0;
                  return (
                    <div key={unit} className="grid justify-items-center gap-[0.3em]">
                      <Ring share={share} reduced={reduced}>
                        <Digits digits={digits} reduced={reduced} />
                      </Ring>
                      <UnitName>{name}</UnitName>
                    </div>
                  );
                }
                return (
                  <div key={unit} className="grid justify-items-center gap-[0.2em]">
                    {variant === "flip" ? (
                      <div className="flex gap-[0.08em]">
                        {places(digits).map(({ place, digit }) => (
                          <Flap key={place} digit={digit} reduced={reduced} />
                        ))}
                      </div>
                    ) : (
                      <span className="font-semibold tracking-tight">
                        <Digits digits={digits} reduced={reduced} />
                      </span>
                    )}
                    <UnitName>{name}</UnitName>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** "3 days", "days" and "d", in any language. */
function withUnit(value: number, unit: CountdownUnit, locale: string) {
  const style = (unitDisplay: "long" | "narrow") =>
    new Intl.NumberFormat(locale, { style: "unit", unit: unit.slice(0, -1), unitDisplay });
  const only = (parts: Intl.NumberFormatPart[]) =>
    parts.find(({ type }) => type === "unit")?.value ?? unit;
  return {
    text: style("long").format(value),
    name: only(style("long").formatToParts(value)),
    short: only(style("narrow").formatToParts(value)),
  };
}

/** Digits with their place from the right, so the ones stay the ones as others come and go. */
const places = (digits: string) =>
  [...digits].map((digit, index) => ({ digit, place: digits.length - index }));

function UnitName({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-xs leading-normal font-normal tracking-normal text-muted-foreground">
      {children}
    </span>
  );
}

const ending =
  "transition-colors duration-(--duration-slow) group-data-ending/countdown:text-primary";

/** Digits that roll down as they change. */
function Digits({ digits, reduced }: { digits: string; reduced: boolean }) {
  return (
    <span className={cn("inline-flex leading-tight", ending)}>
      {places(digits).map(({ digit, place }) => (
        <span
          key={place}
          className="inline-grid justify-items-center overflow-hidden *:col-start-1 *:row-start-1"
        >
          {/* As wide as any digit, so nothing shifts. */}
          <span className="invisible">0</span>
          <AnimatePresence initial={false}>
            <motion.span
              key={digit}
              initial={{ opacity: 0, y: reduced ? 0 : "-70%" }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduced ? 0 : "70%" }}
              transition={{ duration: duration.slow, ease: ease.smooth }}
            >
              {digit}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

const FLIP = 0.26;

/** One card of a station board. The old top half falls, and turns into the new bottom half. */
function Flap({ digit, reduced }: { digit: string; reduced: boolean }) {
  const [{ now, before }, setPair] = React.useState({ now: digit, before: digit });
  if (digit !== now) setPair({ now: digit, before: now });
  const flips = !reduced && before !== now;
  return (
    <span className="relative block h-[1.45em] w-[0.95em] font-semibold [perspective:4em]">
      <Half side="top">{now}</Half>
      <Half side="bottom">{flips ? before : now}</Half>
      {flips && (
        <React.Fragment key={`${before}${now}`}>
          <Half side="top" from={0} to={-90}>
            {before}
          </Half>
          <Half side="bottom" from={90} to={0} delay={FLIP}>
            {now}
          </Half>
        </React.Fragment>
      )}
      {/* The line where it folds. */}
      <span className="absolute inset-x-0 top-1/2 z-10 h-px -translate-y-1/2 bg-background" />
    </span>
  );
}

function Half({
  side,
  from,
  to,
  delay = 0,
  children,
}: {
  side: "top" | "bottom";
  from?: number;
  to?: number;
  delay?: number;
  children: string;
}) {
  const top = side === "top";
  return (
    <motion.span
      initial={from === undefined ? false : { rotateX: from }}
      animate={to === undefined ? undefined : { rotateX: to }}
      transition={{ duration: FLIP, delay, ease: top ? "easeIn" : "easeOut" }}
      className={cn(
        "absolute inset-x-0 h-1/2 overflow-hidden border bg-surface text-surface-foreground backface-hidden",
        top
          ? "top-0 origin-bottom rounded-t-[0.16em] border-b-0"
          : "bottom-0 origin-top rounded-b-[0.16em] border-t-0 shadow-sm",
      )}
    >
      <span
        className={cn(
          "absolute inset-x-0 grid h-[200%] place-items-center leading-none",
          top ? "top-0" : "bottom-0",
          ending,
        )}
      >
        {children}
      </span>
    </motion.span>
  );
}

function Ring({
  share,
  reduced,
  children,
}: {
  share: number;
  reduced: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="relative grid size-[2.6em] place-content-center justify-items-center">
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        fill="none"
        strokeWidth={5}
        className="absolute inset-0 -rotate-90"
      >
        <circle cx="50" cy="50" r="47" className="stroke-muted" />
        <motion.circle
          cx="50"
          cy="50"
          r="47"
          strokeLinecap="round"
          className="stroke-primary"
          initial={false}
          // A round end would still show as a dot at nothing.
          animate={{ pathLength: share, opacity: share > 0 ? 1 : 0 }}
          transition={reduced ? { duration: 0 } : spring.smooth}
        />
      </svg>
      <span className="text-[0.9em] font-semibold">{children}</span>
    </div>
  );
}

export {
  Countdown,
  type CountdownProps,
  type CountdownState,
  type CountdownTime,
  type CountdownUnit,
  splitTime,
  useCountdown,
};
