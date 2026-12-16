"use client";

import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  useChartAnimation,
} from "@eira/ui/components/chart";
import { ToggleGroup, ToggleGroupItem } from "@eira/ui/components/toggle";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Label,
  Line,
  LineChart,
  Pie,
  PieChart,
  type PieSectorShapeProps,
  Sector,
  XAxis,
  YAxis,
} from "recharts";
import { Demo } from "~/app/_components/demo";

/** Repeatable pseudo-random numbers, so server and client draw the same data. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// ——— Bar ————————————————————————————————————————————————————————————————

const visits = months.map((month, i) => ({
  month,
  desktop: Math.round(180 + i * 18 + Math.sin(i / 1.6) * 60),
  mobile: Math.round(120 + i * 22 + Math.cos(i / 1.4) * 50),
}));

const visitsConfig = {
  desktop: { label: "Desktop", color: "var(--chart-1)" },
  mobile: { label: "Mobile", color: "var(--chart-2)" },
} satisfies ChartConfig;

function VisitsChart() {
  const [hidden, setHidden] = useState<string[]>([]);
  const desktop = useChartAnimation(0);
  const mobile = useChartAnimation(1);
  const toggle = (key: string) =>
    setHidden((current) =>
      current.includes(key) ? current.filter((k) => k !== key) : [...current, key],
    );
  return (
    <ChartContainer config={visitsConfig} className="aspect-auto h-72 w-full">
      <BarChart data={visits} margin={{ left: -16, right: 8 }} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={48} />
        <ChartTooltip cursor content={<ChartTooltipContent showTotal />} />
        <ChartLegend content={<ChartLegendContent hiddenKeys={hidden} onSeriesToggle={toggle} />} />
        <Bar
          dataKey="desktop"
          fill="var(--color-desktop)"
          radius={[4, 4, 0, 0]}
          hide={hidden.includes("desktop")}
          {...desktop}
        />
        <Bar
          dataKey="mobile"
          fill="var(--color-mobile)"
          radius={[4, 4, 0, 0]}
          hide={hidden.includes("mobile")}
          {...mobile}
        />
      </BarChart>
    </ChartContainer>
  );
}

// ——— Area ———————————————————————————————————————————————————————————————

const ranges = { "7d": 7, "30d": 30, "90d": 90 } as const;
type Range = keyof typeof ranges;

const traffic = (() => {
  const random = seeded(7);
  let visitors = 900;
  let signups = 140;
  return Array.from({ length: 90 }, (_, i) => {
    visitors = Math.max(400, visitors + (random() - 0.45) * 160);
    signups = Math.max(60, signups + (random() - 0.46) * 30);
    const date = new Date(Date.UTC(2026, 8, 17 + i));
    return {
      date: date.toISOString().slice(0, 10),
      visitors: Math.round(visitors),
      signups: Math.round(signups),
    };
  });
})();

const trafficConfig = {
  visitors: { label: "Visitors", color: "var(--chart-1)" },
  signups: { label: "Sign-ups", color: "var(--chart-5)" },
} satisfies ChartConfig;

const shortDate = (value: string) =>
  new Date(`${value}T00:00:00Z`).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

function TrafficChart() {
  const [range, setRange] = useState<Range>("30d");
  const data = useMemo(() => traffic.slice(-ranges[range]), [range]);
  const visitors = useChartAnimation(0);
  const signups = useChartAnimation(1);
  return (
    <div className="grid w-full gap-4">
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={range}
        onValueChange={(next: string) => next && setRange(next as Range)}
        aria-label="Date range"
        className="justify-self-end"
      >
        <ToggleGroupItem value="7d">7 days</ToggleGroupItem>
        <ToggleGroupItem value="30d">30 days</ToggleGroupItem>
        <ToggleGroupItem value="90d">90 days</ToggleGroupItem>
      </ToggleGroup>
      <ChartContainer config={trafficConfig} className="aspect-auto h-64 w-full">
        <AreaChart data={data} margin={{ left: 8, right: 8 }} accessibilityLayer>
          <defs>
            {(["visitors", "signups"] as const).map((key) => (
              <linearGradient key={key} id={`fill-${key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={`var(--color-${key})`} stopOpacity={0.5} />
                <stop offset="95%" stopColor={`var(--color-${key})`} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={32}
            tickFormatter={shortDate}
          />
          <ChartTooltip
            cursor={{ strokeDasharray: "3 3" }}
            content={
              <ChartTooltipContent
                indicator="line"
                labelFormatter={(_, rows) => shortDate(String(rows[0]?.payload?.date ?? ""))}
              />
            }
          />
          <Area
            dataKey="visitors"
            type="monotone"
            fill="url(#fill-visitors)"
            stroke="var(--color-visitors)"
            strokeWidth={2}
            {...visitors}
          />
          <Area
            dataKey="signups"
            type="monotone"
            fill="url(#fill-signups)"
            stroke="var(--color-signups)"
            strokeWidth={2}
            {...signups}
          />
        </AreaChart>
      </ChartContainer>
    </div>
  );
}

// ——— Line ———————————————————————————————————————————————————————————————

const latency = months.slice(0, 8).map((month, i) => ({
  month,
  p50: Math.round(82 - i * 3 + Math.sin(i) * 6),
  p95: Math.round(210 - i * 9 + Math.cos(i * 1.3) * 18),
}));

const latencyConfig = {
  p50: { label: "Median", color: "var(--chart-1)" },
  p95: { label: "95th percentile", color: "var(--chart-3)" },
} satisfies ChartConfig;

function LatencyChart() {
  const p50 = useChartAnimation(0);
  const p95 = useChartAnimation(1);
  return (
    <ChartContainer config={latencyConfig} className="aspect-auto h-60 w-full">
      <LineChart data={latency} margin={{ left: 0, right: 12, top: 8 }} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={56} unit=" ms" />
        <ChartTooltip
          content={<ChartTooltipContent indicator="dashed" formatter={(value) => `${value} ms`} />}
        />
        <Line
          dataKey="p50"
          type="monotone"
          stroke="var(--color-p50)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 5 }}
          {...p50}
        />
        <Line
          dataKey="p95"
          type="monotone"
          stroke="var(--color-p95)"
          strokeWidth={2}
          strokeDasharray="5 4"
          dot={{ r: 3, fill: "var(--color-p95)" }}
          activeDot={{ r: 5 }}
          {...p95}
        />
      </LineChart>
    </ChartContainer>
  );
}

// ——— Donut ——————————————————————————————————————————————————————————————

const browsers = [
  { browser: "chrome", visitors: 1260, fill: "var(--color-chrome)" },
  { browser: "safari", visitors: 870, fill: "var(--color-safari)" },
  { browser: "firefox", visitors: 410, fill: "var(--color-firefox)" },
  { browser: "edge", visitors: 290, fill: "var(--color-edge)" },
  { browser: "other", visitors: 170, fill: "var(--color-other)" },
];

const browsersConfig = {
  visitors: { label: "Visitors" },
  chrome: { label: "Chrome", color: "var(--chart-1)" },
  safari: { label: "Safari", color: "var(--chart-2)" },
  firefox: { label: "Firefox", color: "var(--chart-3)" },
  edge: { label: "Edge", color: "var(--chart-4)" },
  other: { label: "Other", color: "var(--chart-5)" },
} satisfies ChartConfig;

/** A number that counts up to its value. */
function useCountUp(value: number) {
  const count = useMotionValue(0);
  const text = useTransform(count, (v) => Math.round(v).toLocaleString());
  useEffect(() => {
    const controls = animate(count, value, { duration: 0.9, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [count, value]);
  return text;
}

function ActiveSlice(props: PieSectorShapeProps) {
  return (
    <Sector
      {...props}
      outerRadius={(props.outerRadius ?? 0) + (props.isActive ? 6 : 0)}
      style={{ transition: "all var(--duration-slow) var(--ease-spring)" }}
    />
  );
}

function BrowsersChart() {
  const animation = useChartAnimation();
  const total = browsers.reduce((sum, b) => sum + b.visitors, 0);
  const count = useCountUp(total);
  return (
    <ChartContainer config={browsersConfig} className="mx-auto aspect-square h-64">
      <PieChart accessibilityLayer>
        <ChartTooltip content={<ChartTooltipContent nameKey="browser" hideLabel />} />
        <Pie
          data={browsers}
          dataKey="visitors"
          nameKey="browser"
          innerRadius="62%"
          outerRadius="88%"
          paddingAngle={2}
          cornerRadius={4}
          strokeWidth={0}
          shape={ActiveSlice}
          {...animation}
        >
          {browsers.map((entry) => (
            <Cell key={entry.browser} fill={entry.fill} />
          ))}
          <Label
            content={({ viewBox }) => {
              if (!viewBox || !("cx" in viewBox)) return null;
              return (
                <g>
                  <foreignObject
                    x={(viewBox.cx ?? 0) - 60}
                    y={(viewBox.cy ?? 0) - 26}
                    width={120}
                    height={52}
                  >
                    <div className="grid place-items-center leading-tight">
                      <motion.span className="text-2xl font-semibold tabular-nums">
                        {count}
                      </motion.span>
                      <span className="text-xs text-muted-foreground">Visitors</span>
                    </div>
                  </foreignObject>
                </g>
              );
            }}
          />
        </Pie>
        <ChartLegend content={<ChartLegendContent nameKey="browser" />} />
      </PieChart>
    </ChartContainer>
  );
}

export function ChartShowcase() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Demo
        title="Bar chart"
        description="Bars grow in, one series after the other. The tooltip glides between months and sums them; click a legend item to hide or show its series."
        wide
        className="block"
      >
        <VisitsChart />
      </Demo>
      <Demo
        title="Area chart"
        description="Switching the range morphs the areas to the new data instead of redrawing them."
        wide
        className="block"
      >
        <TrafficChart />
      </Demo>
      <Demo
        title="Line chart"
        description="Lines trace in from the left. The dashed indicator in the tooltip matches the dashed series."
        className="block"
      >
        <LatencyChart />
      </Demo>
      <Demo
        title="Donut chart"
        description="Slices sweep round while the total counts up; the slice under the pointer springs outwards."
        className="block"
      >
        <BrowsersChart />
      </Demo>
    </div>
  );
}
