"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { NumberTicker } from "@/components/ui/number-ticker";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Stages people pass through, narrowing as they drop off: sent, opened, clicked, bought.
 *
 *   <Funnel
 *     label="Spring campaign"
 *     data={[
 *       { name: "Sent", value: 12000 },
 *       { name: "Opened", value: 5280 },
 *       { name: "Clicked", value: 1310 },
 *       { name: "Bought", value: 264 },
 *     ]}
 *   />
 *
 * Each stage's bar is drawn to scale against the first, with the share of the first beside
 * its name. Between stages, a band joins the bars and shows how many went on to the next
 * stage and how many were lost. Bars widen from the centre one after another when the
 * funnel scrolls into view. Screen readers get an ordered list with every number.
 */

type FunnelStage = { name: string; value: number };

type FunnelProps = Omit<React.ComponentProps<"div">, "children"> & {
  data: FunnelStage[];
  /** Names the funnel for screen readers. */
  label: string;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** The bars' colour, any CSS colour. Defaults to the first chart colour. */
  color?: string;
  /** Hide the conversion and drop-off between stages. */
  hideConversion?: boolean;
};

/** Whether the element has scrolled into view, once. */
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
      { threshold: 0.3 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return seen;
}

/** The gap between stages a step takes to animate in. */
const STAGGER = 0.12;

function Funnel({
  data,
  label,
  format,
  locale,
  color = "var(--chart-1)",
  hideConversion = false,
  className,
  ...props
}: FunnelProps) {
  const reduced = useReducedMotionConfig();
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const [active, setActive] = React.useState<number | null>(null);

  const first = Math.max(0, data[0]?.value ?? 0) || 1;
  const number = new Intl.NumberFormat(locale, format);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  // Never narrower than a sliver, so a tiny last stage still shows.
  const widthOf = (value: number) => Math.max(1.5, (Math.max(0, value) / first) * 100);

  return (
    <div
      ref={ref}
      data-slot="funnel"
      className={cn("grid gap-0", className)}
      onPointerLeave={() => setActive(null)}
      {...props}
    >
      <ol aria-label={label} className="sr-only">
        {data.map((stage, index) => {
          const previous = data[index - 1];
          return (
            <li key={stage.name}>
              {stage.name}: {number.format(stage.value)}, {percent.format(stage.value / first)} of{" "}
              {data[0]?.name}
              {previous && previous.value > 0
                ? `, ${percent.format(stage.value / previous.value)} of ${previous.name}`
                : ""}
            </li>
          );
        })}
      </ol>
      {data.map((stage, index) => {
        const next = data[index + 1];
        const width = widthOf(stage.value);
        const dimmed = active !== null && active !== index;
        return (
          <React.Fragment key={stage.name}>
            <div
              aria-hidden="true"
              data-slot="funnel-stage"
              onPointerEnter={() => setActive(index)}
              className={cn(
                "grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_auto] items-center gap-x-3 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto] sm:gap-x-5",
                "transition-opacity duration-(--duration-fast)",
                dimmed && "opacity-55",
              )}
            >
              <span className="grid min-w-0">
                <span className="truncate text-sm font-medium">{stage.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {percent.format(stage.value / first)}
                </span>
              </span>
              <span className="flex h-10 justify-center">
                <motion.span
                  className="h-full rounded-md"
                  style={{ backgroundColor: color }}
                  initial={false}
                  animate={{
                    width: `${seen ? width : 0}%`,
                    opacity:
                      active === index ? 1 : 0.92 - index * (0.4 / Math.max(1, data.length - 1)),
                  }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : {
                          width: { ...spring.smooth, delay: seen ? index * STAGGER : 0 },
                          opacity: { duration: duration.fast },
                        }
                  }
                />
              </span>
              <NumberTicker
                value={seen ? stage.value : 0}
                format={format}
                locale={locale}
                className="min-w-16 text-right text-sm font-semibold"
              />
            </div>
            {next && (
              <div
                aria-hidden="true"
                data-slot="funnel-step"
                className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_auto] items-center gap-x-3 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto] sm:gap-x-5"
              >
                <span className="text-xs text-muted-foreground tabular-nums">
                  {!hideConversion && stage.value > 0 && (
                    <>↓ {percent.format(next.value / stage.value)}</>
                  )}
                </span>
                <motion.svg
                  viewBox="0 0 100 10"
                  preserveAspectRatio="none"
                  className="h-6 w-full"
                  initial={false}
                  animate={{ opacity: seen ? 1 : 0 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : {
                          duration: duration.slow,
                          ease: ease.smooth,
                          delay: seen ? (index + 1) * STAGGER + 0.15 : 0,
                        }
                  }
                >
                  <polygon
                    points={[
                      `${50 - width / 2},0`,
                      `${50 + width / 2},0`,
                      `${50 + widthOf(next.value) / 2},10`,
                      `${50 - widthOf(next.value) / 2},10`,
                    ].join(" ")}
                    style={{ fill: color }}
                    className="opacity-15"
                  />
                </motion.svg>
                <span className="min-w-16 text-right text-xs text-destructive/80 tabular-nums">
                  {!hideConversion && `−${number.format(Math.max(0, stage.value - next.value))}`}
                </span>
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export { Funnel, type FunnelProps, type FunnelStage };
