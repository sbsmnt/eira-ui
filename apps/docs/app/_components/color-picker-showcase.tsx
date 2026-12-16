"use client";

import { ColorPicker, ColorPickerPanel } from "@eira/ui/components/color-picker";
import { Label } from "@eira/ui/components/label";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const swatches = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#14b8a6",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#0f172a",
  "#ffffff",
];

function LabelColour() {
  const [colour, setColour] = useState("#8b5cf6");
  return (
    <div className="grid gap-2">
      <Label htmlFor="label-colour">Label colour</Label>
      <div className="flex flex-wrap items-center gap-3">
        <ColorPicker
          id="label-colour"
          label="Label colour"
          value={colour}
          onValueChange={setColour}
          swatches={swatches}
        />
        <span
          className="rounded-full px-2.5 py-0.5 text-xs font-medium text-white transition-colors duration-(--duration-base)"
          style={{ backgroundColor: colour }}
        >
          Design review
        </span>
      </div>
    </div>
  );
}

function Inline() {
  const [colour, setColour] = useState("#14b8a6cc");
  return (
    <div className="flex w-full flex-wrap items-start gap-6">
      <ColorPickerPanel value={colour} onValueChange={setColour} alpha swatches={swatches} />
      <div className="grid min-w-48 flex-1 gap-3">
        <div className="relative grid h-32 place-items-center overflow-hidden rounded-xl border bg-[conic-gradient(var(--color-muted)_25%,transparent_0_50%,var(--color-muted)_0_75%,transparent_0)] bg-[length:16px_16px]">
          <div
            className="absolute inset-4 rounded-lg shadow-lg transition-colors duration-(--duration-fast)"
            style={{ backgroundColor: colour }}
          />
        </div>
        <p className="font-mono text-sm">{colour}</p>
        <p className="text-sm text-muted-foreground">
          The value gains two hex digits for opacity only while it&apos;s below 100%.
        </p>
      </div>
    </div>
  );
}

export function ColorPickerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="In a form"
        description="A swatch button that opens the picker. Drag in the square, slide the hue, type a hex or pick a swatch."
        className="block"
      >
        <LabelColour />
      </Demo>
      <Demo title="Disabled" description="Can't be opened or focused." className="block">
        <ColorPicker label="Accent" defaultValue="#f97316" disabled />
      </Demo>
      <Demo
        title="Inline, with opacity"
        description="ColorPickerPanel sits in the page without a popover. alpha adds an opacity slider over a checkerboard. Where the browser has one, the eyedropper picks a colour from anywhere on screen."
        wide
        className="block"
      >
        <Inline />
      </Demo>
    </div>
  );
}
