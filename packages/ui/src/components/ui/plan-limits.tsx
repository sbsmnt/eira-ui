"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Shows what a plan allows and how much is left, and speaks up when something runs low.
 *
 *   <PlanLimits
 *     plan="Starter"
 *     limits={[
 *       { id: "projects", label: "Projects", used: 4, max: 5 },
 *       { id: "storage", label: "Storage", used: 3.2, max: 10, unit: "GB" },
 *       { id: "guests", label: "Guests", used: 12, max: null },
 *     ]}
 *     resets="Starts again on 1 January"
 *     action={<Button size="sm">Upgrade</Button>}
 *   />
 *
 * A bar turns amber at 80% and red once it's full, and always says so in words too. Use
 * `LimitMeter` for one on its own, with `adding` to show what something would take up before
 * it's done. `LimitNotice` stays out of sight until a limit is close, and `LockedFeature` shows
 * a glimpse of what another plan has.
 */

type PlanLimit = {
  id: string;
  label: string;
  used: number;
  /** The most the plan allows, or null for no limit. */
  max: number | null;
  /** After the numbers, such as "GB". */
  unit?: string;
  icon?: React.ReactNode;
};

type LimitLevel = "fine" | "close" | "full" | "over";

/** How near a limit is. "close" starts at `warnAt`, a share from 0 to 1. Default 0.8. */
function limitLevel(used: number, max: number | null, warnAt = 0.8): LimitLevel {
  if (max === null) return "fine";
  if (used > max) return "over";
  if (used >= max) return "full";
  return used >= max * warnAt ? "close" : "fine";
}

const bars: Record<LimitLevel, string> = {
  fine: "bg-primary",
  close: "bg-amber-500",
  full: "bg-destructive",
  over: "bg-destructive",
};

const words: Record<LimitLevel, string> = {
  fine: "text-muted-foreground",
  close: "text-amber-700 dark:text-amber-400",
  full: "text-destructive",
  over: "text-destructive",
};

/** Numbers as people write them. 0.1 + 0.2 comes to 0.3, and there are two decimals at most. */
const numbers = (locale: string) => {
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  return (value: number, unit?: string) => `${format.format(value)}${unit ? ` ${unit}` : ""}`;
};

/* -------------------------------------------------------------------------------------------- */
/* One limit                                                                                    */
/* -------------------------------------------------------------------------------------------- */

type LimitMeterProps = Omit<React.ComponentProps<"div">, "children" | "id"> &
  Omit<PlanLimit, "id"> & {
    /** What something would use up, drawn in stripes after what's used. */
    adding?: number;
    /** The share, from 0 to 1, where it turns amber. Default 0.8. */
    warnAt?: number;
    locale?: string;
  };

function LimitMeter({
  label,
  used,
  max,
  unit,
  icon,
  adding = 0,
  warnAt = 0.8,
  locale = "en",
  className,
  ...props
}: LimitMeterProps) {
  const reduced = useReducedMotionConfig();
  const name = React.useId();
  const write = numbers(locale);
  const after = used + adding;
  const level = limitLevel(after, max, warnAt);
  const share = (value: number) =>
    max === null ? 0 : max <= 0 ? (value > 0 ? 1 : 0) : Math.min(1, Math.max(0, value / max));
  const left = max === null ? 0 : max - after;
  const state =
    max === null
      ? "No limit"
      : adding > 0
        ? left < 0
          ? `${write(-left, unit)} too many`
          : `${write(left, unit)} left after this`
        : {
            fine: `${write(left, unit)} left`,
            close: `Only ${write(left, unit)} left`,
            full: "None left",
            over: `${write(-left, unit)} over`,
          }[level];
  const transition = reduced ? { duration: 0 } : spring.smooth;

  return (
    <div
      data-slot="limit-meter"
      data-level={level}
      className={cn("grid gap-2 text-sm", className)}
      {...props}
    >
      <div className="flex items-baseline justify-between gap-3">
        <span id={name} className="flex min-w-0 items-center gap-2 font-medium">
          {icon && (
            <span aria-hidden="true" className="shrink-0 text-muted-foreground [&>svg]:size-4">
              {icon}
            </span>
          )}
          <span className="truncate">{label}</span>
        </span>
        <span className="shrink-0 text-muted-foreground tabular-nums">
          <span className="font-medium text-foreground">
            {write(used, max === null ? unit : undefined)}
          </span>
          {max !== null && ` of ${write(max, unit)}`}
        </span>
      </div>
      {max !== null && (
        // biome-ignore lint/a11y/useSemanticElements: <meter> can't hold two animated parts
        <div
          role="meter"
          aria-labelledby={name}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={Math.min(used, max)}
          aria-valuetext={`${write(used)} of ${write(max, unit)}. ${state}`}
          className="relative h-2 overflow-hidden rounded-full bg-muted"
        >
          {adding > 0 && (
            <motion.span
              initial={false}
              animate={{ width: `${share(after) * 100}%` }}
              transition={transition}
              className={cn(
                "absolute inset-y-0 left-0 rounded-full opacity-60",
                "[mask-image:repeating-linear-gradient(-45deg,black_0_3px,transparent_3px_6px)]",
                bars[level],
              )}
            />
          )}
          <motion.span
            // Fills up from nothing the first time it's seen.
            initial={{ width: "0%" }}
            whileInView={{ width: `${share(used) * 100}%` }}
            viewport={{ once: true }}
            transition={transition}
            className={cn(
              "absolute inset-y-0 left-0 rounded-full transition-colors duration-(--duration-slow)",
              bars[level],
            )}
          />
        </div>
      )}
      <span className={cn("text-xs tabular-nums transition-colors", words[level])}>{state}</span>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* The plan                                                                                     */
/* -------------------------------------------------------------------------------------------- */

type PlanLimitsProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** The plan's name. */
  plan: string;
  limits: PlanLimit[];
  /** When it all starts again, in words. */
  resets?: React.ReactNode;
  /** Such as a button to upgrade. */
  action?: React.ReactNode;
  warnAt?: number;
  locale?: string;
};

function PlanLimits({
  plan,
  limits,
  resets,
  action,
  warnAt = 0.8,
  locale = "en",
  className,
  ...props
}: PlanLimitsProps) {
  const heading = React.useId();
  const at = (level: LimitLevel) =>
    limits.filter(({ used, max }) => limitLevel(used, max, warnAt) === level);
  const out = [...at("over"), ...at("full")];
  const close = at("close");
  const names = (list: PlanLimit[]) =>
    new Intl.ListFormat(locale).format(list.map(({ label }) => label));
  const summary =
    out.length > 0
      ? `No room left: ${names(out)}`
      : close.length > 0
        ? `Running low: ${names(close)}`
        : "Plenty left of everything";

  return (
    <section
      aria-labelledby={heading}
      data-slot="plan-limits"
      className={cn(
        "grid w-full gap-5 rounded-xl border bg-surface p-5 text-surface-foreground",
        className,
      )}
      {...props}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-0.5">
          <h3 id={heading} className="font-semibold">
            {plan} plan
          </h3>
          <p
            className={cn(
              "text-sm",
              words[out.length > 0 ? "full" : close.length > 0 ? "close" : "fine"],
            )}
          >
            {summary}
          </p>
        </div>
        {action}
      </div>
      <ul className="grid gap-5">
        {limits.map(({ id, ...limit }) => (
          <li key={id}>
            <LimitMeter warnAt={warnAt} locale={locale} {...limit} />
          </li>
        ))}
      </ul>
      {resets && <p className="border-t pt-4 text-xs text-muted-foreground">{resets}</p>}
    </section>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Speaking up                                                                                  */
/* -------------------------------------------------------------------------------------------- */

type LimitNoticeProps = Omit<React.ComponentProps<"div">, "children" | "id"> &
  Omit<PlanLimit, "id" | "icon"> & {
    action?: React.ReactNode;
    /** Adds a button to put it away. It comes back when things get worse. */
    dismissible?: boolean;
    warnAt?: number;
    locale?: string;
  };

/** A line that only shows once a limit is close, for the place where people would run into it. */
function LimitNotice({
  label,
  used,
  max,
  unit,
  action,
  dismissible = false,
  warnAt = 0.8,
  locale = "en",
  className,
  ...props
}: LimitNoticeProps) {
  const reduced = useReducedMotionConfig();
  const level = limitLevel(used, max, warnAt);
  const [closed, setClosed] = React.useState<LimitLevel | null>(null);
  // Back to normal, so it can speak up again the next time.
  if (level === "fine" && closed !== null) setClosed(null);
  const write = numbers(locale);
  const open = max !== null && level !== "fine" && closed !== level;
  const things = label.toLocaleLowerCase(locale);
  const text =
    max === null
      ? ""
      : level === "close"
        ? `You've used ${write(used, unit)} of your ${write(max, unit)} ${things}.`
        : level === "full"
          ? `You've used all of your ${write(max, unit)} ${things}.`
          : `You're ${write(used - max, unit)} over your ${write(max, unit)} ${things}.`;

  return (
    <div role="status" data-slot="limit-notice-region">
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="notice"
            initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, height: "auto" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={spring.smooth}
            className="overflow-hidden"
          >
            <div
              data-slot="limit-notice"
              className={cn(
                "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border px-4 py-2.5 text-sm transition-colors",
                level === "close"
                  ? "border-amber-500/40 bg-amber-500/10"
                  : "border-destructive/40 bg-destructive/10",
                className,
              )}
              {...props}
            >
              <span className="min-w-0 flex-1 basis-48 text-pretty">{text}</span>
              {action}
              {dismissible && (
                <button
                  type="button"
                  aria-label="Put this away"
                  onClick={() => setClosed(level)}
                  className="grid size-7 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    className="size-4"
                  >
                    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                  </svg>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* What another plan has                                                                        */
/* -------------------------------------------------------------------------------------------- */

type LockedFeatureProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** Default true. Set it to false and the children are simply shown. */
  locked?: boolean;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
};

/**
 * A blurred glimpse of something another plan has. What's inside is still in the page for
 * anyone who looks, so put a sample there and never the real thing.
 */
function LockedFeature({
  locked = true,
  title,
  description,
  action,
  className,
  children,
  ...props
}: LockedFeatureProps) {
  const reduced = useReducedMotionConfig();
  return (
    <div data-slot="locked-feature" className={cn("relative isolate", className)} {...props}>
      <div
        inert={locked}
        aria-hidden={locked || undefined}
        className={cn(
          "transition-[filter,opacity] duration-(--duration-slow) ease-(--ease-smooth)",
          locked && "opacity-35 blur-[5px] select-none",
        )}
      >
        {children}
      </div>
      <AnimatePresence initial={false}>
        {locked && (
          <motion.div
            exit={{ opacity: 0, ...(reduced ? {} : { scale: 0.96 }) }}
            className="absolute inset-0 z-10 grid place-content-center justify-items-center gap-3 p-4 text-center text-sm"
          >
            <span
              aria-hidden="true"
              className="grid size-10 place-items-center rounded-full border bg-surface text-muted-foreground shadow-sm"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
              >
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </span>
            <div className="grid max-w-xs gap-1">
              <p className="font-semibold">{title}</p>
              {description && <p className="text-pretty text-muted-foreground">{description}</p>}
            </div>
            {action}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export {
  type LimitLevel,
  LimitMeter,
  type LimitMeterProps,
  LimitNotice,
  type LimitNoticeProps,
  LockedFeature,
  type LockedFeatureProps,
  limitLevel,
  type PlanLimit,
  PlanLimits,
  type PlanLimitsProps,
};
