"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { NumberTicker } from "@/components/ui/number-ticker";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A ranked list of labelled bars: top products, best-selling sizes, busiest countries.
 *
 *   <BarList
 *     data={[
 *       { name: "Linen shirt", value: 1240 },
 *       { name: "Canvas tote", value: 860 },
 *       { name: "Wool socks", value: 410 },
 *     ]}
 *     format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
 *   />
 *   <BarList data={sizes} showShare onSelect={(item) => setSize(item.name)} />
 *
 * The longest bar fills the row and the others are drawn to scale. Bars grow in one after
 * another when the list scrolls into view; when the data changes they resize and the rows
 * slide to their new rank. `showShare` adds each item's share of the total. With `onSelect`,
 * each row is a button.
 */

type BarListItem = {
  name: string;
  value: number;
  /** Shown before the name, such as a flag or a product icon. */
  icon?: React.ReactNode;
  /** The bar's colour, any CSS colour. Defaults to the list's colour. */
  color?: string;
};

type BarListProps = Omit<React.ComponentProps<"ul">, "children" | "onSelect"> & {
  data: BarListItem[];
  /** "desc" (the default) ranks the largest first; "none" keeps the given order. */
  sort?: "desc" | "asc" | "none";
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** Show each item's share of the total after its value. */
  showShare?: boolean;
  /** The bars' colour, any CSS colour. Defaults to the first chart colour. */
  color?: string;
  /** Makes each row a button. */
  onSelect?: (item: BarListItem) => void;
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
      { threshold: 0.2 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return seen;
}

function BarList({
  data,
  sort = "desc",
  format,
  locale,
  showShare = false,
  color = "var(--chart-1)",
  onSelect,
  className,
  ...props
}: BarListProps) {
  const reduced = useReducedMotionConfig();
  const ref = React.useRef<HTMLUListElement>(null);
  const seen = useSeen(ref);

  const items = React.useMemo(() => {
    if (sort === "none") return data;
    const sign = sort === "desc" ? -1 : 1;
    return [...data].sort((a, b) => sign * (a.value - b.value));
  }, [data, sort]);
  const largest = Math.max(0, ...items.map((item) => item.value)) || 1;
  const total = items.reduce((sum, item) => sum + Math.max(0, item.value), 0) || 1;
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });

  return (
    <ul ref={ref} data-slot="bar-list" className={cn("grid gap-1.5", className)} {...props}>
      {items.map((item, index) => {
        const width = (Math.max(0, item.value) / largest) * 100;
        const share = Math.max(0, item.value) / total;
        const fill = item.color ?? color;
        const row = (
          <>
            <span className="relative flex h-8 min-w-0 flex-1 items-center">
              <motion.span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 rounded-md"
                style={{ backgroundColor: `color-mix(in oklab, ${fill} 26%, transparent)` }}
                initial={false}
                animate={{ width: `${seen ? width : 0}%` }}
                transition={
                  reduced ? { duration: 0 } : { ...spring.smooth, delay: seen ? index * 0.05 : 0 }
                }
              />
              <span className="relative flex min-w-0 items-center gap-2 px-2.5 text-sm [&_svg]:size-4 [&_svg]:shrink-0">
                {item.icon}
                <span className="truncate">{item.name}</span>
              </span>
            </span>
            <span className="flex shrink-0 items-baseline gap-2 text-sm">
              <NumberTicker
                value={seen ? item.value : 0}
                format={format}
                locale={locale}
                className="font-medium"
              />
              {showShare && (
                <span className="w-12 text-right text-xs text-muted-foreground tabular-nums">
                  {percent.format(share)}
                </span>
              )}
            </span>
          </>
        );

        return (
          <motion.li
            key={item.name}
            layout={reduced ? false : "position"}
            transition={spring.smooth}
            data-slot="bar-list-item"
          >
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(item)}
                className={cn(
                  "-mx-1.5 flex w-[calc(100%+0.75rem)] cursor-pointer items-center gap-4 rounded-lg px-1.5 py-0.5 text-left outline-none",
                  "transition-colors duration-(--duration-fast) hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                {row}
              </button>
            ) : (
              <div className="flex items-center gap-4">{row}</div>
            )}
          </motion.li>
        );
      })}
    </ul>
  );
}

export { BarList, type BarListItem, type BarListProps };
