"use client";

import * as React from "react";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkline } from "@/components/ui/sparkline";
import { cn } from "@/lib/utils";

/**
 * A number for a dashboard: a label, the value, how it changed, and a sparkline.
 *
 *   <Stat
 *     label="Revenue"
 *     value={48210}
 *     format={{ style: "currency", currency: "EUR" }}
 *     change={0.124}
 *     changeLabel="vs last month"
 *     data={[31, 35, 34, 39, 42, 48]}
 *   />
 *
 * When it first scrolls into view the value rolls up from zero and the sparkline draws itself
 * from left to right; later changes roll from the old value. `change` is a fraction (0.124 for
 * +12.4%), shown green and pointing up when it rises; set `invert` for numbers where down is
 * good, such as churn. While `loading`, skeletons hold the value and the line's places.
 */

type StatProps = Omit<React.ComponentProps<"div">, "children"> & {
  label: React.ReactNode;
  value: number;
  /** Options for Intl.NumberFormat, such as { style: "currency", currency: "USD" }. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** The change as a fraction: 0.124 is +12.4%. */
  change?: number;
  /** Text after the change, such as "vs last month". */
  changeLabel?: React.ReactNode;
  /** Down is good, so a fall shows green. */
  invert?: boolean;
  /** Points for the sparkline, oldest first. */
  data?: number[];
  /** Shows skeletons in place of the value, change and line. */
  loading?: boolean;
  /** An icon or action in the top corner. */
  action?: React.ReactNode;
};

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

function Stat({
  label,
  value,
  format,
  locale,
  change,
  changeLabel,
  invert = false,
  data,
  loading = false,
  action,
  className,
  ...props
}: StatProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(root);
  const ready = seen && !loading;
  // The skeleton unmounts the ticker while loading, so remember where it was to roll from.
  const shownBefore = React.useRef(0);
  React.useEffect(() => {
    if (ready) shownBefore.current = value;
  });
  const rising = change === undefined ? null : change > 0 ? true : change < 0 ? false : null;
  const good = rising === null ? null : rising !== invert;
  const changeText =
    change === undefined
      ? null
      : new Intl.NumberFormat(locale, {
          style: "percent",
          maximumFractionDigits: 1,
          signDisplay: "exceptZero",
        }).format(change);

  return (
    <div
      ref={root}
      data-slot="stat"
      aria-busy={loading || undefined}
      className={cn(
        "grid gap-3 rounded-xl border bg-surface p-5 text-surface-foreground shadow-xs",
        className,
      )}
      {...props}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        {action}
      </div>

      {/* Screen readers get the real value at once, not the rolling one. */}
      <p className="sr-only">
        {loading ? "Loading" : new Intl.NumberFormat(locale, format).format(value)}
      </p>
      <Skeleton loading={loading} className="h-9 w-32">
        <p aria-hidden="true" className="text-3xl font-semibold tracking-tight">
          {/* Rolls up from zero the first time it's seen, then from each old value. */}
          <NumberTicker
            value={ready ? value : 0}
            from={shownBefore.current}
            format={format}
            locale={locale}
          />
        </p>
      </Skeleton>

      {(changeText !== null || changeLabel) && (
        <Skeleton loading={loading} className="h-5 w-40">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            {changeText !== null && (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium tabular-nums",
                  good === null
                    ? "bg-muted text-muted-foreground"
                    : good
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                      : "bg-destructive/15 text-destructive",
                )}
              >
                {rising !== null && (
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className={cn("size-3", !rising && "rotate-180")}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 19V5M5 12l7-7 7 7" />
                  </svg>
                )}
                {changeText}
              </span>
            )}
            {changeLabel && <span className="text-muted-foreground">{changeLabel}</span>}
          </p>
        </Skeleton>
      )}

      {data && data.length > 0 && (
        <Skeleton loading={loading} className="h-9 w-full">
          <Sparkline
            data={data}
            tone={good === null ? "primary" : good ? "positive" : "negative"}
            ready={ready}
          />
        </Skeleton>
      )}
    </div>
  );
}

export type { StatProps };
export { Stat };
