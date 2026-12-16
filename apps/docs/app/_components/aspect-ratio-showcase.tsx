"use client";

import { AspectRatio } from "@eira/ui/components/aspect-ratio";
import { Demo } from "~/app/_components/demo";

const ratios = [
  ["16 / 9", 16 / 9, 220],
  ["4 / 3", 4 / 3, 150],
  ["1 / 1", 1, 30],
  ["3 / 4", 3 / 4, 300],
] as const;

export function AspectRatioShowcase() {
  return (
    <Demo
      wide
      title="Common shapes"
      description="Each frame keeps its shape as the page narrows, and the space is held before anything loads. Images and videos inside fill the frame and crop to fit."
      className="grid grid-cols-2 items-start gap-4 sm:grid-cols-4"
    >
      {ratios.map(([label, ratio, hue]) => (
        <figure key={label} className="grid gap-2">
          <AspectRatio
            ratio={ratio}
            className="rounded-lg"
            style={{
              background: `radial-gradient(circle at 30% 25%, oklch(0.8 0.12 ${hue}), oklch(0.45 0.14 ${hue + 50}))`,
            }}
          >
            <span className="absolute inset-0 grid place-items-center font-mono text-sm text-white/90">
              {label}
            </span>
          </AspectRatio>
          <figcaption className="text-xs text-muted-foreground">
            ratio={"{"}
            {label}
            {"}"}
          </figcaption>
        </figure>
      ))}
    </Demo>
  );
}
