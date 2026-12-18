"use client";

import { Button } from "@eira/ui/components/button";
import {
  ScrollReveal,
  type ScrollRevealEffect,
  ScrollRevealGroup,
} from "@eira/ui/components/scroll-reveal";
import { ArrowDown, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const days = [
  { title: "Arrive", text: "Drop your bags and walk down to the water." },
  { title: "Wander", text: "Narrow streets, tiled walls and no plan at all." },
  { title: "Taste", text: "Custard tarts, still warm. Have two." },
  { title: "Rest", text: "A long lunch, then a longer nap." },
];

function Story() {
  const [round, setRound] = useState(0);
  return (
    <div className="w-full max-w-lg overflow-hidden rounded-xl border bg-background">
      <section
        key={round}
        aria-label="Four days in Porto"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keyboard has to reach it
        tabIndex={0}
        className="h-96 overflow-x-hidden overflow-y-auto px-8 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <div className="grid h-full place-content-center justify-items-center gap-3 text-center">
          <p className="text-3xl font-semibold tracking-tight">Four days in Porto</p>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            Scroll down <ArrowDown className="size-4" />
          </p>
        </div>
        {days.map(({ title, text }, index) => (
          <ScrollReveal key={title} effect={index % 2 ? "right" : "left"} className="py-12">
            <p className="text-sm text-muted-foreground">Day {index + 1}</p>
            <p className="text-2xl font-semibold tracking-tight">{title}</p>
            <p className="mt-1 text-muted-foreground">{text}</p>
          </ScrollReveal>
        ))}
        <ScrollReveal effect="zoom" className="grid justify-items-center py-12">
          <Button variant="outline" onClick={() => setRound(round + 1)}>
            <RotateCcw /> Start over
          </Button>
        </ScrollReveal>
      </section>
    </div>
  );
}

const effects: ScrollRevealEffect[] = [
  "rise",
  "drop",
  "left",
  "right",
  "zoom",
  "shrink",
  "pop",
  "tilt",
  "flip",
  "turn",
  "unfold",
  "wipe",
  "curtain",
  "iris",
  "blur",
  "fade",
];

function Effects() {
  const [round, setRound] = useState(0);
  const [plays, setPlays] = useState<Partial<Record<ScrollRevealEffect, number>>>({});
  return (
    <div className="grid w-full gap-4">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <ScrollRevealGroup>
          {effects.map((effect) => (
            <li key={effect}>
              <button
                type="button"
                aria-label={`Play ${effect} again`}
                onClick={() => setPlays({ ...plays, [effect]: (plays[effect] ?? 0) + 1 })}
                className="w-full cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ScrollReveal
                  key={`${round}-${plays[effect] ?? 0}`}
                  as="span"
                  effect={effect}
                  className="grid h-24 place-items-center rounded-lg border bg-muted text-sm font-medium"
                >
                  {effect}
                </ScrollReveal>
              </button>
            </li>
          ))}
        </ScrollRevealGroup>
      </ul>
      <Button
        size="sm"
        variant="outline"
        className="justify-self-center"
        onClick={() => setRound(round + 1)}
      >
        <RotateCcw /> Play all again
      </Button>
    </div>
  );
}

export function ScrollRevealShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="A story"
        description="Scroll inside the box, and each day comes in as you reach it."
        className="flex justify-center"
      >
        <Story />
      </Demo>
      <Demo
        title="Sixteen effects, one after another"
        description="In a group, whatever comes into view together follows one another. Click one to see it again."
      >
        <Effects />
      </Demo>
    </div>
  );
}
