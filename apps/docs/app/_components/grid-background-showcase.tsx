"use client";

import { Button } from "@eira/ui/components/button";
import { GridBackground, type GridPattern } from "@eira/ui/components/grid-background";
import { ArrowRight, Pause, Play } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function Hero() {
  const [paused, setPaused] = useState(false);
  return (
    <GridBackground
      fade="center"
      beams={5}
      paused={paused}
      className="grid min-h-96 place-content-center justify-items-center gap-5 rounded-xl border bg-background px-6 py-16 text-center"
    >
      <p className="max-w-md text-4xl font-semibold tracking-tight text-balance">
        Plans that line up
      </p>
      <p className="max-w-sm text-pretty text-muted-foreground">
        Draw the floor, move the walls and see the light change through the day.
      </p>
      <Button size="lg">
        Start a drawing <ArrowRight />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label={paused ? "Play the background" : "Pause the background"}
        className="absolute right-3 bottom-3"
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play /> : <Pause />}
      </Button>
    </GridBackground>
  );
}

const patterns: { name: GridPattern; size: number }[] = [
  { name: "lines", size: 32 },
  { name: "dots", size: 20 },
  { name: "crosses", size: 32 },
];

export function GridBackgroundShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Behind a hero"
        description="Move the pointer across it and the lines light up. Beams run along them by themselves."
        className="block"
      >
        <Hero />
      </Demo>
      <Demo
        title="Patterns"
        description="Lines, dots or crosses, at any size."
        className="grid gap-4 sm:grid-cols-3"
      >
        {patterns.map(({ name, size }) => (
          <GridBackground
            key={name}
            pattern={name}
            size={size}
            gridClassName="bg-foreground/20"
            className="grid h-56 place-items-center rounded-xl border bg-background"
          >
            <p className="rounded-full border bg-background px-3 py-1 text-sm font-medium">
              {name}
            </p>
          </GridBackground>
        ))}
      </Demo>
      <Demo
        title="Fading out"
        description="Keep it at the top, bottom or center, and it melts into the page."
        className="grid gap-4 sm:grid-cols-3"
      >
        {(["top", "center", "bottom"] as const).map((fade) => (
          <GridBackground
            key={fade}
            fade={fade}
            size={24}
            color="var(--chart-3)"
            gridClassName="bg-foreground/20"
            className="grid h-56 place-items-center rounded-xl border bg-background"
          >
            <p className="rounded-full border bg-background px-3 py-1 text-sm font-medium">
              {fade}
            </p>
          </GridBackground>
        ))}
      </Demo>
    </div>
  );
}
