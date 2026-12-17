"use client";

import { BarList } from "@eira/ui/components/bar-list";
import { ToggleGroup, ToggleGroupItem } from "@eira/ui/components/toggle";
import { Link2, Mail, Search, Share2 } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const revenue = {
  week: [
    { name: "Linen shirt", value: 4820 },
    { name: "Canvas tote", value: 2310 },
    { name: "Wool socks", value: 1940 },
    { name: "Denim jacket", value: 3650 },
    { name: "Leather belt", value: 1120 },
  ],
  month: [
    { name: "Linen shirt", value: 16400 },
    { name: "Canvas tote", value: 11200 },
    { name: "Wool socks", value: 5300 },
    { name: "Denim jacket", value: 18900 },
    { name: "Leather belt", value: 6100 },
  ],
};

function TopProducts() {
  const [period, setPeriod] = useState<"week" | "month">("week");
  return (
    <div className="grid w-full max-w-xl gap-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium">Revenue by product</p>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          aria-label="Period"
          value={period}
          onValueChange={(next: string) => next && setPeriod(next as "week" | "month")}
        >
          <ToggleGroupItem value="week">7 days</ToggleGroupItem>
          <ToggleGroupItem value="month">30 days</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <BarList
        data={revenue[period]}
        format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      />
    </div>
  );
}

const sources = [
  { name: "Newsletter", value: 1840, icon: <Mail /> },
  { name: "Search", value: 1210, icon: <Search /> },
  { name: "Social", value: 730, icon: <Share2 /> },
  { name: "Direct link", value: 410, icon: <Link2 /> },
];

function TrafficSources() {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div className="grid w-full max-w-xl gap-3">
      <BarList data={sources} color="var(--chart-2)" onSelect={(item) => setPicked(item.name)} />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {picked ? `Showing visits from ${picked}.` : "Choose a source to filter by it."}
      </p>
    </div>
  );
}

export function BarListShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Top products"
        description="Ranked largest first and drawn to scale. Switch the period: bars resize and rows slide to their new rank."
      >
        <TopProducts />
      </Demo>
      <Demo
        title="Sizes, with shares"
        description="showShare adds each item's share of the total, here units sold by size."
      >
        <BarList
          className="w-full max-w-xl"
          showShare
          color="var(--chart-3)"
          data={[
            { name: "XS", value: 140 },
            { name: "S", value: 620 },
            { name: "M", value: 980 },
            { name: "L", value: 710 },
            { name: "XL", value: 260 },
          ]}
        />
      </Demo>
      <Demo
        title="Clickable, with icons"
        description="With onSelect each row is a button, to drill into a source. Icons sit before the name."
      >
        <TrafficSources />
      </Demo>
    </div>
  );
}
