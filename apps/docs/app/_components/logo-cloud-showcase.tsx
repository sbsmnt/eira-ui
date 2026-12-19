"use client";

import { Button } from "@eira/ui/components/button";
import { type Logo, LogoCloud, type LogoCloudProps } from "@eira/ui/components/logo-cloud";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

/** A made-up logo: a shape in its own colour, and the name. */
function Brand({ name, color, shape }: { name: string; color: string; shape: string }) {
  return (
    <span className="flex h-full items-center gap-2">
      <svg viewBox="0 0 24 24" aria-hidden="true" style={{ color }}>
        <path d={shape} fill="currentColor" fillRule="evenodd" />
      </svg>
      <span className="text-[calc(var(--logo)*0.65)] font-semibold tracking-tight">{name}</span>
    </span>
  );
}

const logos: Logo[] = [
  ["Harbour", "#0ea5e9", "M3 4h18v4l-9 5-9-5zM3 12l9 5 9-5v4l-9 5-9-5z"],
  ["Fern", "#16a34a", "M4 20C4 10 10 4 20 4c0 10-6 16-16 16z"],
  ["Lantern", "#f59e0b", "M9 2h6v3h3v14h-3v3H9v-3H6V5h3zM10 8v8h4V8z"],
  ["Northwind", "#6366f1", "M12 2l9 20-9-5-9 5z"],
  ["Tidal", "#06b6d4", "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 5a5 5 0 0 1 0 10z"],
  ["Quarry", "#ef4444", "M3 13h8v8H3zM13 13h8v8h-8zM8 3h8v8H8z"],
  ["Meadow", "#84cc16", "M12 2a5 5 0 0 1 5 5 5 5 0 0 1-5 15A5 5 0 0 1 7 7a5 5 0 0 1 5-5z"],
  [
    "Orbital",
    "#d946ef",
    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 6a4 4 0 1 1 0 8 4 4 0 0 1 0-8z",
  ],
].map(([name = "", color = "", shape = ""]) => ({
  id: name.toLowerCase(),
  name,
  logo: <Brand name={name} color={color} shape={shape} />,
  href: `#${name.toLowerCase()}`,
}));

function Turns() {
  const [effect, setEffect] = useState<LogoCloudProps["effect"]>("blur");
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10">
      <LogoCloud
        label="Places that use it, a few at a time"
        title="Small places with big evenings"
        layout="swap"
        effect={effect}
        logos={logos}
      />
      <div className="flex flex-wrap justify-center gap-2">
        {(["blur", "slide", "flip"] as const).map((name) => (
          <Button
            key={name}
            size="sm"
            className="capitalize"
            variant={name === effect ? "primary" : "outline"}
            aria-pressed={name === effect}
            onClick={() => setEffect(name)}
          >
            {name}
          </Button>
        ))}
      </div>
    </div>
  );
}

function Lines() {
  return <LogoCloud label="Places that use it" logos={logos} />;
}

function Boxes() {
  return (
    <LogoCloud
      label="Places that use it, in boxes"
      layout="boxes"
      logos={logos}
      height="1.375rem"
    />
  );
}

function Scrolling() {
  return (
    <LogoCloud
      label="Places that use it, scrolling"
      layout="marquee"
      color="full"
      logos={logos}
      height="1.5rem"
    />
  );
}

function Names() {
  return (
    <LogoCloud
      label="Places we've been"
      title="No logos yet? Names will do."
      logos={["Crumb", "Paper Lane", "Salt & Oak", "Studio Nove", "The Long Room"].map((name) => ({
        id: name,
        name,
      }))}
    />
  );
}

export function LogoCloudShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Taking turns"
        description="Eight logos in four places. Point at them and they hold still."
        className="block"
      >
        <Turns />
      </Demo>
      <Demo
        title="In a row"
        description="In one tone, until you point at one. They wrap onto as many lines as they need."
        className="block"
      >
        <Lines />
      </Demo>
      <Demo
        title="In boxes"
        description="A cell each, and the whole cell is the link."
        className="block"
      >
        <Boxes />
      </Demo>
      <Demo
        title="Scrolling past"
        description="A Marquee of them, here in their own colours."
        className="block"
      >
        <Scrolling />
      </Demo>
      <Demo
        title="Just names"
        description="Leave out the logo and the name is written instead."
        className="block"
      >
        <Names />
      </Demo>
    </div>
  );
}
