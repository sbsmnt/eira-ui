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

/** Relative luminance of a hex colour, as WCAG defines it. */
function luminance(hex: string) {
  const channel = (i: number) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** Near-black or white, whichever reads better on the colour. */
function readableOn(hex: string) {
  const l = luminance(hex);
  // Contrast against white is 1.05 / (l + 0.05); against near-black (#0a0a0a) it's (l + 0.05) / 0.053.
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.053 ? "#ffffff" : "#0a0a0a";
}

/** Both demos share their recent colours, and keep them across visits. */
const recentKey = "eira-docs-recent-colours";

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
          recent
          recentStorageKey={recentKey}
        />
        <span
          className="rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors duration-(--duration-base)"
          style={{ backgroundColor: colour, color: readableOn(colour) }}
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
      <ColorPickerPanel
        value={colour}
        onValueChange={setColour}
        alpha
        swatches={swatches}
        recent
        recentStorageKey={recentKey}
      />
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
        description="A swatch button that opens the picker. Drag in the square, slide the hue, type a hex or pick a swatch. Colours you settle on join the Recent row."
        className="block"
      >
        <LabelColour />
      </Demo>
      <Demo title="Disabled" description="Can't be opened or focused." className="block">
        <ColorPicker label="Accent" defaultValue="#f97316" disabled />
      </Demo>
      <Demo
        title="Inline, with opacity"
        description="ColorPickerPanel sits in the page without a popover. alpha adds an opacity slider over a checkerboard. Where the browser has one, the eyedropper picks a colour from anywhere on screen. With recentStorageKey, both pickers here share their recent colours and keep them for your next visit."
        wide
        className="block"
      >
        <Inline />
      </Demo>
    </div>
  );
}
