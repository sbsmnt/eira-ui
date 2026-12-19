"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import * as RechartsPrimitive from "recharts";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Charts built on Recharts, themed with Eira's tokens and animated to match the rest of the
 * system. The API follows shadcn's chart, so its examples carry over.
 *
 *   const config = {
 *     visits: { label: "Visits", color: "var(--chart-1)" },
 *   } satisfies ChartConfig;
 *
 *   <ChartContainer config={config} className="aspect-auto h-64 w-full">
 *     <BarChart data={data}>
 *       <CartesianGrid vertical={false} />
 *       <XAxis dataKey="month" />
 *       <ChartTooltip content={<ChartTooltipContent />} />
 *       <Bar dataKey="visits" fill="var(--color-visits)" radius={4} {...useChartAnimation()} />
 *     </BarChart>
 *   </ChartContainer>
 *
 * Each key in the config becomes a `--color-<key>` variable inside the chart, with an
 * optional separate colour for dark mode. Series draw in with an ease-out curve (bars grow,
 * lines trace, slices sweep) and stagger by `index`; `useChartAnimation` returns those
 * settings and turns them off under reduced motion. The tooltip glides between points and
 * its rows pop in, and ChartLegendContent can toggle series on and off.
 */

const THEMES = { light: "", dark: ".dark" } as const;

type ChartConfig = Record<
  string,
  {
    label?: React.ReactNode;
    icon?: React.ComponentType<{ className?: string }>;
  } & (
    | { color?: string; theme?: never }
    | { color?: never; theme: Record<keyof typeof THEMES, string> }
  )
>;

type ChartContextValue = { config: ChartConfig; reducedMotion: boolean };

const ChartContext = React.createContext<ChartContextValue | null>(null);

function useChart() {
  const context = React.useContext(ChartContext);
  if (!context) throw new Error("useChart must be used inside a <ChartContainer />.");
  return context;
}

/** Ease-out quart: quick to start, settling softly, like Eira's `ease.smooth`. */
const easeOut = (t: number) => 1 - (1 - t) ** 4;

/**
 * Animation props for a Bar, Line, Area or Pie, spread onto the series. `index` staggers
 * series so they draw in one after another. Under reduced motion they appear at once.
 */
function useChartAnimation(index = 0) {
  const context = React.useContext(ChartContext);
  const reducedMotionConfig = useReducedMotionConfig();
  const reduced = context?.reducedMotion ?? !!reducedMotionConfig;
  return {
    isAnimationActive: !reduced,
    animationBegin: index * 120,
    animationDuration: 700,
    animationEasing: easeOut,
  } as const;
}

type ChartContainerProps = React.ComponentProps<"div"> & {
  config: ChartConfig;
  children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>["children"];
  /** Props for the ResponsiveContainer, e.g. `initialDimension` for server rendering. */
  responsive?: Omit<React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>, "children">;
};

function ChartContainer({
  id,
  className,
  children,
  config,
  responsive,
  ...props
}: ChartContainerProps) {
  const uniqueId = React.useId();
  const chartId = `chart-${id ?? uniqueId.replace(/:/g, "")}`;
  const reducedMotion = !!useReducedMotionConfig();

  return (
    <ChartContext.Provider value={{ config, reducedMotion }}>
      <div
        data-slot="chart"
        data-chart={chartId}
        className={cn(
          "flex aspect-video justify-center text-xs",
          // Recharts draws with its own greys; point them at the theme instead.
          "[&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground",
          "[&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/70",
          "[&_.recharts-curve.recharts-tooltip-cursor]:stroke-border",
          "[&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border",
          "[&_.recharts-radial-bar-background-sector]:fill-muted",
          "[&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted/60 [&_.recharts-rectangle.recharts-tooltip-cursor]:stroke-transparent",
          "[&_.recharts-reference-line_[stroke='#ccc']]:stroke-border",
          "[&_.recharts-dot[stroke='#fff']]:stroke-surface",
          "[&_.recharts-sector[stroke='#fff']]:stroke-surface",
          "[&_.recharts-layer]:outline-hidden [&_.recharts-sector]:outline-hidden [&_.recharts-surface]:outline-hidden",
          // Bars and slices brighten on hover.
          "[&_.recharts-bar-rectangle]:transition-opacity [&_.recharts-bar-rectangle]:duration-(--duration-fast)",
          "[&_.recharts-pie-sector]:transition-[opacity,scale] [&_.recharts-pie-sector]:duration-(--duration-base)",
          className,
        )}
        {...props}
      >
        <ChartStyle id={chartId} config={config} />
        <RechartsPrimitive.ResponsiveContainer {...responsive}>
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

/** Writes the config's colours as `--color-<key>` variables scoped to one chart. */
function ChartStyle({ id, config }: { id: string; config: ChartConfig }) {
  const entries = Object.entries(config).filter(([, item]) => item.theme || item.color);
  if (!entries.length) return null;

  const css = Object.entries(THEMES)
    .map(([theme, prefix]) => {
      const lines = entries
        .map(([key, item]) => {
          const color = item.theme?.[theme as keyof typeof THEMES] ?? item.color;
          return color ? `  --color-${key}: ${color};` : null;
        })
        .filter(Boolean)
        .join("\n");
      return `${prefix} [data-chart=${id}] {\n${lines}\n}`;
    })
    .join("\n");

  // biome-ignore lint/security/noDangerouslySetInnerHtml: the CSS is built from the chart's own config, not from user input
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}

/**
 * The tooltip. It glides from point to point with the theme's spring curve instead of
 * jumping; pass `content={<ChartTooltipContent />}` for Eira's styling.
 */
function ChartTooltip({
  wrapperStyle,
  ...props
}: React.ComponentProps<typeof RechartsPrimitive.Tooltip>) {
  return (
    <RechartsPrimitive.Tooltip
      isAnimationActive={false}
      wrapperStyle={{
        transition:
          "transform var(--duration-slow) var(--ease-spring), opacity var(--duration-fast)",
        outline: "none",
        ...wrapperStyle,
      }}
      {...props}
    />
  );
}

type TooltipEntry = RechartsPrimitive.TooltipPayloadEntry;

/** The config key for a series or data point: `key` itself, or the value it names. */
function configKeyFor(entry: unknown, key: string) {
  if (typeof entry !== "object" || entry === null) return key;
  const record = entry as Record<string, unknown>;
  const inner =
    typeof record.payload === "object" && record.payload !== null
      ? (record.payload as Record<string, unknown>)
      : undefined;
  if (typeof record[key] === "string") return record[key] as string;
  if (inner && typeof inner[key] === "string") return inner[key] as string;
  return key;
}

/** Finds the config entry for a series or data point. */
function configFor(config: ChartConfig, entry: unknown, key: string) {
  return config[configKeyFor(entry, key)] ?? config[key];
}

type ChartTooltipContentProps = {
  className?: string;
} & Partial<
  Pick<RechartsPrimitive.TooltipContentProps, "active" | "payload" | "label" | "coordinate">
> & {
    hideLabel?: boolean;
    hideIndicator?: boolean;
    indicator?: "dot" | "line" | "dashed";
    /** Which field names the series, for charts like Pie where each point is its own series. */
    nameKey?: string;
    /** Which field of the data point holds the label. */
    labelKey?: string;
    labelFormatter?: (label: React.ReactNode, payload: TooltipEntry[]) => React.ReactNode;
    /** Formats each value, e.g. `(value) => value.toLocaleString()`. */
    formatter?: (value: number | string, name: string, entry: TooltipEntry) => React.ReactNode;
    /** Show the sum of all rows under them. */
    showTotal?: boolean;
  };

function ChartTooltipContent({
  active,
  payload,
  label,
  className,
  indicator = "dot",
  hideLabel = false,
  hideIndicator = false,
  labelFormatter,
  formatter,
  nameKey,
  labelKey,
  showTotal = false,
}: ChartTooltipContentProps) {
  // Recharts passes many more props (viewBox, activeIndex…); none of them go on the DOM.
  const { config } = useChart();
  const rows = ((payload ?? []) as TooltipEntry[]).filter((entry) => entry.type !== "none");

  const heading = React.useMemo(() => {
    if (hideLabel || !rows.length) return null;
    const first = rows[0];
    const key = labelKey ?? String(first?.dataKey ?? first?.name ?? "value");
    const item = configFor(config, first, key);
    const value =
      !labelKey && typeof label === "string" ? (config[label]?.label ?? label) : item?.label;
    if (labelFormatter) return labelFormatter(value ?? label, rows);
    return value ?? label;
  }, [hideLabel, rows, labelKey, config, label, labelFormatter]);

  const total = rows.reduce((sum, entry) => sum + (Number(entry.value) || 0), 0);
  const nest = rows.length === 1 && indicator !== "dot";

  return (
    <AnimatePresence>
      {active && rows.length > 0 && (
        <motion.div
          data-slot="chart-tooltip"
          initial={{ opacity: 0, scale: 0.92, y: 4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={spring.snappy}
          className={cn(
            "grid min-w-32 origin-bottom-left items-start gap-1.5 rounded-lg border bg-surface/95 px-2.5 py-1.5 text-xs text-surface-foreground shadow-lg backdrop-blur-sm",
            className,
          )}
        >
          {!nest && heading != null && <div className="font-medium">{heading}</div>}
          <div className="grid gap-1.5">
            {rows.map((entry, index) => {
              const key = String(nameKey ?? entry.name ?? entry.dataKey ?? "value");
              const item = configFor(config, entry, key);
              const color =
                (entry.payload as { fill?: string } | undefined)?.fill ?? entry.color ?? undefined;
              return (
                <motion.div
                  key={String(entry.dataKey ?? index)}
                  layout="position"
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ ...spring.snappy, delay: index * 0.03 }}
                  className={cn(
                    "flex w-full flex-wrap items-stretch gap-2 [&>svg]:size-2.5 [&>svg]:text-muted-foreground",
                    indicator === "dot" && "items-center",
                  )}
                >
                  {item?.icon ? (
                    <item.icon />
                  ) : (
                    !hideIndicator && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "shrink-0 rounded-[2px] border-(--indicator) bg-(--indicator)",
                          {
                            "size-2.5": indicator === "dot",
                            "w-1": indicator === "line",
                            "w-0 border-[1.5px] border-dashed bg-transparent":
                              indicator === "dashed",
                            "my-0.5": nest && indicator === "dashed",
                          },
                        )}
                        style={{ "--indicator": color } as React.CSSProperties}
                      />
                    )
                  )}
                  <div
                    className={cn(
                      "flex flex-1 justify-between gap-4 leading-none",
                      nest ? "items-end" : "items-center",
                    )}
                  >
                    <div className="grid gap-1.5">
                      {nest && heading != null && <div className="font-medium">{heading}</div>}
                      <span className="text-muted-foreground">{item?.label ?? entry.name}</span>
                    </div>
                    {entry.value != null && (
                      <span className="font-mono font-medium text-foreground tabular-nums">
                        {formatter
                          ? formatter(entry.value as number | string, String(entry.name), entry)
                          : typeof entry.value === "number"
                            ? entry.value.toLocaleString()
                            : String(entry.value)}
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
          {showTotal && rows.length > 1 && (
            <div className="flex justify-between gap-4 border-t pt-1.5 leading-none font-medium">
              <span>Total</span>
              <span className="font-mono tabular-nums">{total.toLocaleString()}</span>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The legend. Items keep the order of the series or data, rather than Recharts' A–Z. */
function ChartLegend({
  itemSorter = null,
  ...props
}: React.ComponentProps<typeof RechartsPrimitive.Legend>) {
  return <RechartsPrimitive.Legend itemSorter={itemSorter} {...props} />;
}

type ChartLegendContentProps = {
  className?: string;
  payload?: readonly RechartsPrimitive.LegendPayload[];
  verticalAlign?: "top" | "middle" | "bottom";
  hideIcon?: boolean;
  nameKey?: string;
  /** Series keys that are hidden; their legend items are shown struck through. */
  hiddenKeys?: readonly string[];
  /** Makes each item a button that shows or hides its series. */
  onSeriesToggle?: (key: string) => void;
};

function ChartLegendContent({
  className,
  hideIcon = false,
  payload,
  verticalAlign = "bottom",
  nameKey,
  hiddenKeys = [],
  onSeriesToggle,
}: ChartLegendContentProps) {
  // Recharts passes layout props (chartWidth, iconSize…) too; none of them go on the DOM.
  const { config } = useChart();
  if (!payload?.length) return null;

  return (
    <div
      data-slot="chart-legend"
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-4 gap-y-1",
        verticalAlign === "top" ? "pb-3" : "pt-3",
        className,
      )}
    >
      {payload
        .filter((entry) => entry.type !== "none")
        .map((entry) => {
          const field = String(nameKey ?? entry.dataKey ?? entry.value ?? "value");
          const key = configKeyFor(entry, field);
          const item = configFor(config, entry, field);
          const off = hiddenKeys.includes(key);
          const content = (
            <>
              {item?.icon && !hideIcon ? (
                <item.icon />
              ) : (
                <motion.span
                  aria-hidden="true"
                  animate={{ scale: off ? 0.6 : 1, opacity: off ? 0.4 : 1 }}
                  transition={spring.bouncy}
                  className="size-2.5 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: entry.color }}
                />
              )}
              <span
                className={cn(
                  "transition-[color,text-decoration-color] duration-(--duration-fast)",
                  off && "text-muted-foreground line-through decoration-muted-foreground/60",
                )}
              >
                {item?.label ?? entry.value}
              </span>
            </>
          );
          const shared = "flex items-center gap-1.5 [&>svg]:size-3 [&>svg]:text-muted-foreground";
          return onSeriesToggle ? (
            <button
              key={key}
              type="button"
              aria-pressed={!off}
              onClick={() => onSeriesToggle(key)}
              className={cn(
                shared,
                "-mx-1 cursor-pointer rounded-md px-1 py-0.5 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                "transition-[background-color,scale] duration-(--duration-fast) active:scale-95",
              )}
            >
              {content}
            </button>
          ) : (
            <div key={key} className={shared}>
              {content}
            </div>
          );
        })}
    </div>
  );
}

export {
  type ChartConfig,
  ChartContainer,
  type ChartContainerProps,
  ChartLegend,
  ChartLegendContent,
  type ChartLegendContentProps,
  ChartStyle,
  ChartTooltip,
  ChartTooltipContent,
  type ChartTooltipContentProps,
  useChart,
  useChartAnimation,
};
