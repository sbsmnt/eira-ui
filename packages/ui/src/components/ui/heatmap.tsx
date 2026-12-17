"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A grid of cells coloured by value, to spot patterns across two dimensions: open rate by
 * day and hour, orders by week, sizes by product.
 *
 *   <Heatmap
 *     label="Open rate by send time"
 *     rows={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}
 *     columns={hours}
 *     values={openRates}
 *     format={{ style: "percent", maximumFractionDigits: 1 }}
 *     columnLabelEvery={3}
 *   />
 *
 * `values` holds one array per row, one number per column; `null` marks a cell with no data.
 * Colours run from the muted surface for the lowest value to `color` for the highest. Cells
 * fade in as a wave from the top left when the grid scrolls into view. Pointing at a cell
 * shows its row, column and value, and picks out its row and column labels. It's a real
 * table underneath, so screen readers can read it cell by cell.
 */

type HeatmapProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Names the grid; read out as the table's caption. */
  label: string;
  rows: string[];
  columns: string[];
  /** One array per row, one value per column. `null` marks a cell with no data. */
  values: (number | null)[][];
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** The colour of the highest value, any CSS colour. Defaults to the first chart colour. */
  color?: string;
  /** The value that maps to the lightest colour. Defaults to the lowest value. */
  min?: number;
  /** The value that maps to the strongest colour. Defaults to the highest value. */
  max?: number;
  /** Label every nth column, for long runs such as 24 hours. */
  columnLabelEvery?: number;
  /** Hide the scale under the grid. */
  hideLegend?: boolean;
};

type Hovered = { row: number; column: number; x: number; y: number };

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

/** The cell colour for a position on the scale, from 0 (lowest) to 1 (highest). */
function shade(color: string, t: number) {
  return `color-mix(in oklab, ${color} ${Math.round(12 + t * 88)}%, var(--muted))`;
}

function Heatmap({
  label,
  rows,
  columns,
  values,
  format,
  locale,
  color = "var(--chart-1)",
  min: minProp,
  max: maxProp,
  columnLabelEvery = 1,
  hideLegend = false,
  className,
  ...props
}: HeatmapProps) {
  const reduced = useReducedMotionConfig();
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const [hovered, setHovered] = React.useState<Hovered | null>(null);

  const numbers = values.flat().filter((value): value is number => value != null);
  const min = minProp ?? (numbers.length ? Math.min(...numbers) : 0);
  const max = maxProp ?? (numbers.length ? Math.max(...numbers) : 1);
  const span = max - min || 1;
  const number = new Intl.NumberFormat(locale, format);
  const longestRow = Math.max(3, ...rows.map((row) => row.length));

  const point = (row: number, column: number, cell: HTMLElement) => {
    const box = ref.current?.getBoundingClientRect();
    const rect = cell.getBoundingClientRect();
    if (!box) return;
    setHovered({
      row,
      column,
      x: rect.left - box.left + rect.width / 2,
      y: rect.top - box.top,
    });
  };
  const hoveredValue = hovered ? values[hovered.row]?.[hovered.column] : undefined;

  return (
    <div
      ref={ref}
      data-slot="heatmap"
      className={cn("relative grid gap-3", className)}
      onPointerLeave={() => setHovered(null)}
      {...props}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-max table-fixed border-separate border-spacing-[3px] text-xs">
          <caption className="sr-only">{label}</caption>
          <thead>
            <tr>
              {/* The table's layout is fixed, so this column is sized to the longest row label;
                  a ch is a little wider than most letters, plus room for the padding. */}
              <th scope="col" style={{ width: `calc(${longestRow * 0.85}ch + 0.75rem)` }}>
                <span className="sr-only">Row</span>
              </th>
              {columns.map((column, index) => (
                <th
                  key={column}
                  scope="col"
                  className={cn(
                    "min-w-5 pb-1 text-center font-normal whitespace-nowrap text-muted-foreground transition-colors duration-(--duration-fast)",
                    hovered?.column === index && "text-foreground",
                  )}
                >
                  <span className={cn(index % columnLabelEvery !== 0 && "sr-only")}>{column}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={row}>
                <th
                  scope="row"
                  className={cn(
                    "pr-2 text-left font-normal whitespace-nowrap text-muted-foreground transition-colors duration-(--duration-fast)",
                    hovered?.row === rowIndex && "text-foreground",
                  )}
                >
                  {row}
                </th>
                {columns.map((column, columnIndex) => {
                  const value = values[rowIndex]?.[columnIndex] ?? null;
                  const t = value == null ? 0 : Math.min(1, Math.max(0, (value - min) / span));
                  const isHovered = hovered?.row === rowIndex && hovered.column === columnIndex;
                  return (
                    <td
                      key={column}
                      data-slot="heatmap-cell"
                      className="p-0"
                      onPointerEnter={(event) => point(rowIndex, columnIndex, event.currentTarget)}
                    >
                      <motion.div
                        aria-hidden="true"
                        className={cn(
                          "h-7 rounded-[5px]",
                          value == null &&
                            "bg-muted/40 bg-[repeating-linear-gradient(135deg,transparent_0_3px,var(--border)_3px_4px)]",
                          isHovered &&
                            "ring-2 ring-foreground/70 ring-offset-1 ring-offset-background",
                        )}
                        style={value == null ? undefined : { backgroundColor: shade(color, t) }}
                        initial={false}
                        animate={{ opacity: seen ? 1 : 0, scale: seen ? 1 : 0.6 }}
                        transition={
                          reduced
                            ? { duration: 0 }
                            : {
                                ...spring.smooth,
                                delay: seen ? (rowIndex + columnIndex) * 0.012 : 0,
                              }
                        }
                      />
                      <span className="sr-only">
                        {value == null ? "No data" : number.format(value)}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!hideLegend && (
        <div
          aria-hidden="true"
          className="flex items-center justify-end gap-2 text-xs text-muted-foreground"
        >
          <span className="tabular-nums">{number.format(min)}</span>
          <span className="flex gap-0.5">
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <span
                key={t}
                className="size-3 rounded-[3px]"
                style={{ backgroundColor: shade(color, t) }}
              />
            ))}
          </span>
          <span className="tabular-nums">{number.format(max)}</span>
        </div>
      )}

      <AnimatePresence>
        {hovered && (
          // The outer box glides to the cell; the inner one sits centred above it.
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-10"
            initial={{ opacity: 0, x: hovered.x, y: hovered.y - 4 }}
            animate={{ opacity: 1, x: hovered.x, y: hovered.y }}
            exit={{ opacity: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : {
                    x: spring.snappy,
                    y: spring.snappy,
                    opacity: { duration: duration.fast, ease: ease.smooth },
                  }
            }
          >
            <div className="-translate-x-1/2 -translate-y-[calc(100%+8px)] rounded-md border bg-surface px-2.5 py-1.5 text-xs whitespace-nowrap text-surface-foreground shadow-md">
              <span className="font-medium">
                {rows[hovered.row]} · {columns[hovered.column]}
              </span>
              <span className="mt-0.5 block text-muted-foreground tabular-nums">
                {hoveredValue == null ? "No data" : number.format(hoveredValue)}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export { Heatmap, type HeatmapProps };
