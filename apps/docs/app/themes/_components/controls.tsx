"use client";

import { Label } from "@eira/ui/components/label";
import { Slider } from "@eira/ui/components/slider";
import { Switch } from "@eira/ui/components/switch";
import { ToggleGroup, ToggleGroupItem } from "@eira/ui/components/toggle";
import { cn } from "@eira/ui/lib/utils";
import { useId } from "react";

/** The playground's control layouts, built from Eira's own Slider, Toggle group and Switch. */

export function ControlGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-4 border-t pt-5 first:border-t-0 first:pt-0">
      <legend className="float-left mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

export function RangeControl({
  label,
  value,
  min,
  max,
  step,
  format = (v) => String(v),
  hint,
  trackStyle,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format?: (value: number) => string;
  hint?: string;
  /** A background for the track, like the hue gradient. It replaces the filled range. */
  trackStyle?: React.CSSProperties;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span id={id} className="font-medium">
          {label}
        </span>
        <output aria-hidden className="font-mono text-xs text-muted-foreground tabular-nums">
          {format(value)}
        </output>
      </div>
      <Slider
        aria-labelledby={id}
        min={min}
        max={max}
        step={step}
        value={[value]}
        formatValue={format}
        onValueChange={([next]) => next !== undefined && onChange(next)}
        style={
          trackStyle?.background
            ? ({ "--track": trackStyle.background } as React.CSSProperties)
            : undefined
        }
        className={cn(
          trackStyle?.background &&
            "[&_[data-slot=slider-range]]:bg-transparent [&_[data-slot=slider-track]]:h-2 [&_[data-slot=slider-track]]:[background:var(--track)]",
        )}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <span id={id} className="mb-0.5 text-sm font-medium">
        {label}
      </span>
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        aria-labelledby={id}
        value={value}
        // A segmented control always has one option chosen, so ignore clicks that would clear it.
        onValueChange={(next: string) => next && onChange(next as T)}
        className="w-full [&>*]:flex-1"
      >
        {options.map((option) => (
          <ToggleGroupItem key={option.value} value={option.value}>
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

export function SwitchControl({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="grid gap-1">
        <Label htmlFor={id}>{label}</Label>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
