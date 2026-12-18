"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import type * as React from "react";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SegmentedBar } from "@/components/ui/segmented-bar";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * How much of an AI model's context window a conversation has filled, and with what.
 *
 *   <TokenUsage max={200_000} used={42_000} />
 *
 *   <TokenUsage
 *     variant="card"
 *     max={200_000}
 *     parts={[
 *       { name: "Instructions", tokens: 3_200 },
 *       { name: "Files", tokens: 28_000 },
 *       { name: "Messages", tokens: 10_800 },
 *     ]}
 *     cost={0.18}
 *   />
 *
 * The ring is small enough for a PromptInput's toolbar and opens the details when pressed; the
 * card shows them straight away. Both turn amber as the window fills and red when it's nearly
 * full, and say so to screen readers. Whatever you put inside goes under the details, such as a
 * button to summarise the conversation.
 */

type TokenUsagePart = {
  name: string;
  tokens: number;
  /** Any CSS colour. Defaults to the chart colours, in turn. */
  color?: string;
};

type TokenUsageProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The size of the context window, in tokens. */
  max: number;
  /** Tokens used so far. Leave it out when you give `parts`, which add up to it. */
  used?: number;
  /** What the tokens went on. */
  parts?: TokenUsagePart[];
  /** What the conversation has cost so far. */
  cost?: number;
  /** The currency of the cost. Default "USD". */
  currency?: string;
  variant?: "ring" | "card";
  /** What it measures. Default "Context". */
  label?: string;
  /** The share, from 0 to 1, where it turns amber. Default 0.75. */
  warnAt?: number;
  /** The share where it turns red. Default 0.9. */
  alertAt?: number;
  /** For numbers, such as "pt-PT". Fixed by default, so the server and browser agree. */
  locale?: string;
  /** Something to do about it, shown under the details. */
  children?: React.ReactNode;
};

type Level = "ok" | "warn" | "alert" | "over";

const ringColors: Record<Level, string> = {
  ok: "text-primary",
  warn: "text-amber-500",
  alert: "text-destructive",
  over: "text-destructive",
};
const textColors: Record<Level, string> = {
  ok: "text-muted-foreground",
  warn: "text-amber-700 dark:text-amber-400",
  alert: "text-destructive",
  over: "text-destructive",
};
const messages: Record<Level, string> = {
  ok: "",
  warn: "Filling up",
  alert: "Almost full",
  over: "Over the limit",
};

const compact: Intl.NumberFormatOptions = { notation: "compact", maximumFractionDigits: 1 };

function TokenUsage({
  max,
  used: usedProp,
  parts,
  cost,
  currency = "USD",
  variant = "ring",
  label = "Context",
  warnAt = 0.75,
  alertAt = 0.9,
  locale = "en",
  children,
  className,
  ...props
}: TokenUsageProps) {
  const reduced = useReducedMotionConfig();
  const used = usedProp ?? parts?.reduce((sum, part) => sum + part.tokens, 0) ?? 0;
  const share = max > 0 ? used / max : 0;
  const level: Level =
    share > 1 ? "over" : share >= alertAt ? "alert" : share >= warnAt ? "warn" : "ok";
  const tokens = new Intl.NumberFormat(locale, compact);
  // Rounded down, so it only says 100% when it's really full.
  const percent = new Intl.NumberFormat(locale, { style: "percent" }).format(
    Math.floor(share * 100) / 100,
  );
  const summary = `${tokens.format(used)} of ${tokens.format(max)} tokens used, ${percent}`;

  const listed = parts ?? [{ name: "Used", tokens: used }];
  const other = used - listed.reduce((sum, part) => sum + part.tokens, 0);
  const segments = [
    ...listed.map((part) => ({ name: part.name, value: part.tokens, color: part.color })),
    ...(other > 0 ? [{ name: "Other", value: other, color: "var(--muted-foreground)" }] : []),
    ...(used < max ? [{ name: "Free", value: max - used, color: "var(--border)" }] : []),
  ];

  const details = (
    <div className="grid gap-4">
      <div className="grid gap-0.5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-medium">{label}</span>
          {level !== "ok" && (
            <span className={cn("text-xs font-medium", textColors[level])}>{messages[level]}</span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          <NumberTicker
            value={used}
            format={compact}
            locale={locale}
            className="text-xl font-semibold text-foreground"
          />{" "}
          of {tokens.format(max)} tokens
        </p>
      </div>
      <SegmentedBar
        label={`${label} by use`}
        data={segments}
        size="sm"
        legend="value"
        format={compact}
        locale={locale}
      />
      {cost !== undefined && (
        <p className="flex justify-between border-t pt-3 text-sm">
          <span className="text-muted-foreground">Cost so far</span>
          <span className="tabular-nums">
            {new Intl.NumberFormat(locale, {
              style: "currency",
              currency,
              // Small enough that cents alone would often say nothing.
              maximumFractionDigits: cost > 0 && cost < 0.1 ? 4 : 2,
            }).format(cost)}
          </span>
        </p>
      )}
      {children}
    </div>
  );

  const announcement = (
    <span role="status" className="sr-only">
      {level !== "ok" && `${label}: ${messages[level].toLowerCase()}`}
    </span>
  );

  if (variant === "card")
    return (
      <div
        data-slot="token-usage"
        data-level={level}
        className={cn("w-full rounded-xl border bg-surface p-4 text-surface-foreground", className)}
        {...props}
      >
        {details}
        {announcement}
      </div>
    );

  return (
    <div
      data-slot="token-usage"
      data-level={level}
      className={cn("inline-flex shrink-0", className)}
      {...props}
    >
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`${label}: ${summary}`}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs tabular-nums outline-none",
              "transition-colors duration-(--duration-fast) hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent",
              textColors[level],
            )}
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4 -rotate-90">
              <circle
                cx="10"
                cy="10"
                r="8"
                stroke="currentColor"
                strokeWidth="3"
                className="text-foreground/15"
              />
              <motion.circle
                cx="10"
                cy="10"
                r="8"
                stroke="currentColor"
                strokeWidth="3"
                initial={false}
                animate={{ pathLength: Math.min(1, share) }}
                transition={reduced ? { duration: 0 } : spring.smooth}
                className={cn(
                  "transition-colors duration-(--duration-slow)",
                  ringColors[level],
                  used <= 0 && "opacity-0",
                )}
              />
            </svg>
            {percent}
          </button>
        </PopoverTrigger>
        <PopoverContent aria-label={`${label} details`}>{details}</PopoverContent>
      </Popover>
      {announcement}
    </div>
  );
}

export { TokenUsage, type TokenUsagePart, type TokenUsageProps };
