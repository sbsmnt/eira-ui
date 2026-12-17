"use client";

import { Heatmap } from "@eira/ui/components/heatmap";
import { Demo } from "~/app/_components/demo";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hours = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);

// Open rates that peak mid-morning and early evening, a little higher midweek. Made up, but
// the same on every render and on the server.
const openRates = days.map((_, day) =>
  hours.map((_, hour) => {
    const morning = Math.exp(-((hour - 10) ** 2) / 6);
    const evening = 0.7 * Math.exp(-((hour - 19) ** 2) / 5);
    const midweek = 1 - Math.abs(day - 2.5) * 0.06;
    const wobble = 0.015 * Math.sin(day * 7 + hour * 3);
    const rate = Math.max(0.02, (0.06 + 0.32 * (morning + evening)) * midweek + wobble);
    // To a tenth of a percent, as a report would give it.
    return Math.round(rate * 1000) / 1000;
  }),
);

const weeks = Array.from({ length: 12 }, (_, week) => `W${week + 1}`);
const orders = days.map((_, day) =>
  weeks.map((_, week) =>
    Math.round(20 + week * 3 + (day >= 4 ? 18 : 0) + 12 * Math.sin(day + week * 1.7)),
  ),
);

export function HeatmapShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Best time to send"
        description="Open rate by day and hour. Point at a cell for its value; every third hour is labelled, and screen readers get them all."
        className="block"
      >
        <Heatmap
          label="Open rate by send time"
          rows={days}
          columns={hours}
          values={openRates}
          format={{ style: "percent", maximumFractionDigits: 1 }}
          columnLabelEvery={3}
        />
      </Demo>
      <Demo
        title="Sizes by product"
        description="Units sold by product and size. null marks a size the product doesn't come in."
        className="block"
      >
        <Heatmap
          className="max-w-xl"
          label="Units sold by product and size"
          color="var(--chart-2)"
          rows={["Linen shirt", "Slim jeans", "Wool jumper", "Canvas tote"]}
          columns={["XS", "S", "M", "L", "XL"]}
          values={[
            [40, 180, 420, 310, 90],
            [null, 60, 240, 380, 210],
            [30, 120, 260, 200, 140],
            [null, null, 510, null, null],
          ]}
        />
      </Demo>
      <Demo
        title="Orders by week"
        description="A calendar of activity: one column per week, one row per weekday."
        className="block"
      >
        <Heatmap
          className="max-w-2xl"
          label="Orders by weekday and week"
          color="var(--chart-5)"
          rows={days}
          columns={weeks}
          values={orders}
          columnLabelEvery={2}
        />
      </Demo>
    </div>
  );
}
