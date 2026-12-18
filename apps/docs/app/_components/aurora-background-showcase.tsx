"use client";

import { AuroraBackground, type AuroraVariant } from "@eira/ui/components/aurora-background";
import { Button } from "@eira/ui/components/button";
import { ArrowRight, Pause, Play } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function Hero() {
  const [paused, setPaused] = useState(false);
  return (
    <AuroraBackground
      paused={paused}
      className="grid min-h-96 place-content-center justify-items-center gap-5 rounded-xl border bg-background px-6 py-16 text-center"
    >
      <p className="max-w-md text-4xl font-semibold tracking-tight text-balance">
        Good evening from the north
      </p>
      <p className="max-w-sm text-pretty text-muted-foreground">
        Four nights under a wide sky, with nothing else to do but look up.
      </p>
      <Button size="lg">
        See the dates <ArrowRight />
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
    </AuroraBackground>
  );
}

const variants: { name: AuroraVariant; text: string }[] = [
  { name: "drift", text: "Pools of colour that wander" },
  { name: "curtain", text: "Tall rays that sway" },
  { name: "horizon", text: "A glow from the bottom edge" },
];

export function AuroraBackgroundShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Behind a hero"
        description="Wrap your content in it. The colours come from your theme."
        className="block"
      >
        <Hero />
      </Demo>
      <Demo
        title="Variants"
        description="Three ways for the light to move."
        className="grid gap-4 sm:grid-cols-3"
      >
        {variants.map(({ name, text }) => (
          <AuroraBackground
            key={name}
            variant={name}
            className="flex h-56 flex-col justify-between rounded-xl border bg-background p-4"
          >
            <p className="font-medium">{name}</p>
            <p className="text-sm">{text}</p>
          </AuroraBackground>
        ))}
      </Demo>
      <Demo
        title="Your own colours"
        description="Any CSS colours, with how strong and how fast."
        className="grid gap-4 sm:grid-cols-2"
      >
        <AuroraBackground
          variant="horizon"
          colors={["oklch(0.75 0.17 60)", "oklch(0.68 0.2 25)", "oklch(0.7 0.17 350)"]}
          intensity={0.6}
          className="grid h-56 place-items-center rounded-xl border bg-background font-medium"
        >
          Sunset
        </AuroraBackground>
        <AuroraBackground
          variant="curtain"
          colors={["oklch(0.8 0.18 160)", "oklch(0.75 0.14 195)", "oklch(0.65 0.18 290)"]}
          intensity={0.5}
          speed={2}
          className="grid h-56 place-items-center rounded-xl border bg-background font-medium"
        >
          Northern lights, twice as fast
        </AuroraBackground>
      </Demo>
    </div>
  );
}
