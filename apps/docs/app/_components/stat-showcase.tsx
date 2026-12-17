"use client";

import { Button } from "@eira/ui/components/button";
import { Stat } from "@eira/ui/components/stat";
import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

/** The change from the first point to the last, as a fraction. */
function growth(points: number[]) {
  const first = points[0] ?? 0;
  const last = points[points.length - 1] ?? 0;
  return first === 0 ? 0 : (last - first) / first;
}

/** A made-up week of numbers that moves a little on each refresh. */
function week(seed: number, base: number, swing: number) {
  return Array.from({ length: 12 }, (_, at) =>
    Math.round(base + Math.sin((at + seed) * 0.9) * swing + at * swing * 0.15),
  );
}

function Dashboard() {
  const [seed, setSeed] = useState(1);
  const [loading, setLoading] = useState(false);
  const revenue = week(seed, 3800, 400);
  const users = week(seed + 2, 900, 80);
  const churn = week(seed + 5, 30, 4).map((value) => value / 10);
  const last = <T,>(list: T[]) => list[list.length - 1] as T;
  const refresh = () => {
    setLoading(true);
    setTimeout(() => {
      setSeed((value) => value + 1);
      setLoading(false);
    }, 900);
  };

  return (
    <div className="grid w-full gap-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Stat
          label="Revenue"
          value={last(revenue) * 12.5}
          format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
          change={growth(revenue)}
          changeLabel="vs last quarter"
          data={revenue}
          loading={loading}
        />
        <Stat
          label="Active users"
          value={last(users)}
          change={growth(users)}
          changeLabel="this week"
          data={users}
          loading={loading}
        />
        <Stat
          label="Churn"
          value={last(churn) / 100}
          format={{ style: "percent", minimumFractionDigits: 1 }}
          change={growth(churn)}
          changeLabel="lower is better"
          invert
          data={churn}
          loading={loading}
        />
      </div>
      <Button
        variant="outline"
        size="sm"
        className="justify-self-start"
        onClick={refresh}
        loading={loading}
      >
        <RefreshCw aria-hidden="true" />
        Refresh
      </Button>
    </div>
  );
}

export function StatShowcase() {
  return (
    <div className="grid gap-6">
      <Demo
        title="A dashboard row"
        description="Scrolled into view, values roll up from zero and the sparklines draw themselves. Refresh shows skeletons, then rolls each value from where it was. Churn uses invert, so a fall is green."
      >
        <Dashboard />
      </Demo>
    </div>
  );
}
