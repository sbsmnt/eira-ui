"use client";

import { ScrollArea } from "@eira/ui/components/scroll-area";
import { Separator } from "@eira/ui/components/separator";
import { Fragment } from "react";
import { Demo } from "~/app/_components/demo";

const releases = Array.from({ length: 40 }, (_, index) => `v1.${40 - index}.0`);

const palettes = [
  ["Ocean", 220],
  ["Forest", 150],
  ["Sunset", 30],
  ["Berry", 330],
  ["Lavender", 280],
  ["Citrus", 95],
  ["Coral", 15],
  ["Slate", 250],
] as const;

export function ScrollAreaShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Vertical"
        description="The scrollbar fades in while you hover or scroll, and the thumb widens under the pointer. The edges fade where there's more to see, and the fade eases away at the ends."
      >
        <ScrollArea className="h-72 w-48 rounded-lg border">
          <div className="p-4">
            <p className="mb-3 text-sm font-medium">Releases</p>
            {releases.map((release, index) => (
              <Fragment key={release}>
                {index > 0 && <Separator className="my-2" />}
                <p className="text-sm tabular-nums">{release}</p>
              </Fragment>
            ))}
          </div>
        </ScrollArea>
      </Demo>
      <Demo
        title="Horizontal"
        description="A row that scrolls sideways, with its own fades on the left and right. Shift and the mouse wheel, or a sideways trackpad swipe, scroll it."
      >
        <ScrollArea orientation="horizontal" className="w-full rounded-lg border">
          <div className="flex w-max gap-3 p-4">
            {palettes.map(([name, hue]) => (
              <figure key={name} className="grid w-32 shrink-0 gap-2">
                <div
                  className="h-24 rounded-md"
                  style={{
                    background: `linear-gradient(135deg, oklch(0.75 0.14 ${hue}), oklch(0.5 0.16 ${hue + 40}))`,
                  }}
                />
                <figcaption className="text-xs text-muted-foreground">{name}</figcaption>
              </figure>
            ))}
          </div>
        </ScrollArea>
      </Demo>
    </div>
  );
}
