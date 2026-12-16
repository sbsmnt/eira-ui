"use client";

import { Field, FieldDescription, FieldLabel } from "@eira/ui/components/field";
import { Slider } from "@eira/ui/components/slider";
import { Volume1, Volume2, VolumeX } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const euros = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

function VolumeDemo() {
  const [volume, setVolume] = useState([60]);
  const level = volume[0] ?? 0;
  const Icon = level === 0 ? VolumeX : level < 50 ? Volume1 : Volume2;
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Volume</FieldLabel>
      <div className="flex items-center gap-3">
        <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <Slider value={volume} onValueChange={setVolume} formatValue={(v) => `${v}%`} showValue />
      </div>
    </Field>
  );
}

function PriceDemo() {
  const [range, setRange] = useState([40, 180]);
  return (
    <Field className="w-full max-w-sm">
      <div className="flex items-baseline justify-between">
        <FieldLabel>Price</FieldLabel>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {euros.format(range[0] ?? 0)} – {euros.format(range[1] ?? 0)}
        </span>
      </div>
      <Slider
        value={range}
        onValueChange={setRange}
        min={0}
        max={250}
        step={5}
        minStepsBetweenThumbs={4}
        thumbLabels={["Minimum price", "Maximum price"]}
        formatValue={euros.format}
      />
      <FieldDescription>Drag either end, or focus one and use the arrow keys.</FieldDescription>
    </Field>
  );
}

export function SliderShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Value bubble"
        description="The thumb grows under the pointer and springs back when let go. With showValue, a bubble shows the value while you hover, focus or drag."
      >
        <VolumeDemo />
      </Demo>
      <Demo
        title="Range"
        description="Two thumbs, each with its own name for screen readers, and a minimum gap between them."
      >
        <PriceDemo />
      </Demo>
      <Demo title="Disabled" description="Can't be moved or focused." className="max-w-sm">
        <Slider aria-label="Disabled slider" defaultValue={[30]} disabled />
      </Demo>
    </div>
  );
}
