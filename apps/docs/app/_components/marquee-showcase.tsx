"use client";

import { Button } from "@eira/ui/components/button";
import { Marquee } from "@eira/ui/components/marquee";
import {
  Feather,
  Hexagon,
  Leaf,
  Mountain,
  Orbit,
  Pause,
  Play,
  Sparkles,
  Waves,
} from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const teams = [
  { name: "Northwind", icon: Mountain },
  { name: "Lumen", icon: Sparkles },
  { name: "Harbor", icon: Waves },
  { name: "Fernway", icon: Leaf },
  { name: "Orbital", icon: Orbit },
  { name: "Quill", icon: Feather },
  { name: "Hexa", icon: Hexagon },
];

function Logos() {
  return (
    <Marquee label="Teams using Eira" className="w-full">
      {teams.map(({ name, icon: Icon }) => (
        <span
          key={name}
          className="flex items-center gap-2 text-lg font-semibold tracking-tight text-muted-foreground"
        >
          <Icon className="size-5" aria-hidden="true" />
          {name}
        </span>
      ))}
    </Marquee>
  );
}

const quotes = [
  { text: "The motion feels considered, not decorative.", who: "Product designer" },
  { text: "We swapped our dialogs in an afternoon.", who: "Frontend lead" },
  { text: "Reduced motion just works, everywhere.", who: "Accessibility reviewer" },
  { text: "The theme playground sold the team.", who: "Design systems lead" },
];

function Quote({ text, who }: { text: string; who: string }) {
  return (
    <figure className="w-64 rounded-lg border bg-background p-4">
      <blockquote className="text-sm">“{text}”</blockquote>
      <figcaption className="mt-2 text-xs text-muted-foreground">{who}</figcaption>
    </figure>
  );
}

function Quotes() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="grid w-full gap-3">
      <Marquee label="What people say" paused={paused} speed={30} gap="0.75rem">
        {quotes.map((quote) => (
          <Quote key={quote.text} {...quote} />
        ))}
      </Marquee>
      <Marquee
        label="What people say, continued"
        direction="right"
        paused={paused}
        speed={30}
        gap="0.75rem"
      >
        {[...quotes].reverse().map((quote) => (
          <Quote key={quote.text} {...quote} />
        ))}
      </Marquee>
      <Button
        variant="outline"
        size="sm"
        className="justify-self-start"
        onClick={() => setPaused((value) => !value)}
      >
        {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        {paused ? "Play" : "Pause"}
      </Button>
    </div>
  );
}

const updates = [
  "Deploy #482 passed",
  "Ana joined Design",
  "Invoice 1043 paid",
  "Backup finished",
  "3 new comments",
  "Build cache cleared",
];

function Feed() {
  return (
    <Marquee label="Latest activity" direction="up" speed={24} gap="0.5rem" className="h-48 w-56">
      {updates.map((update) => (
        <span key={update} className="w-full rounded-md bg-muted px-3 py-2 text-sm">
          {update}
        </span>
      ))}
    </Marquee>
  );
}

export function MarqueeShowcase() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Demo
        wide
        title="Logos"
        description="Children repeat as often as it takes to fill the row, and fade out at both ends. Hover to ease it to a stop."
      >
        <Logos />
      </Demo>
      <Demo
        title="Both ways, with a pause button"
        description="direction sets the way it travels. paused stops it from outside, which pages with long-running motion should offer."
      >
        <Quotes />
      </Demo>
      <Demo
        title="Vertical"
        description="up and down run in a column; give it a height. With reduced motion it stands still and scrolls by hand."
        className="justify-center"
      >
        <Feed />
      </Demo>
    </div>
  );
}
