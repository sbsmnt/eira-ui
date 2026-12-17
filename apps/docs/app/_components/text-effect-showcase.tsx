"use client";

import { Button } from "@eira/ui/components/button";
import { TextEffect } from "@eira/ui/components/text-effect";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function Replay({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick}>
      <RotateCcw aria-hidden="true" />
      Replay
    </Button>
  );
}

function Rise() {
  const [run, setRun] = useState(0);
  return (
    <div className="grid w-full gap-4">
      <TextEffect key={`w${run}`} as="h3" className="text-3xl font-semibold tracking-tight">
        Components that feel alive.
      </TextEffect>
      <TextEffect key={`l${run}`} by="letter" delay={0.4} className="text-lg text-muted-foreground">
        Built to move with intent.
      </TextEffect>
      <div>
        <Replay onClick={() => setRun((value) => value + 1)} />
      </div>
    </div>
  );
}

function Type() {
  const [run, setRun] = useState(0);
  return (
    <div className="grid w-full gap-4">
      <div className="rounded-lg bg-muted p-4 font-mono text-sm">
        <span className="text-muted-foreground">$ </span>
        <TextEffect key={run} as="span" effect="type" speed={28}>
          pnpm dlx shadcn@latest add @eira/text-effect
        </TextEffect>
      </div>
      <div>
        <Replay onClick={() => setRun((value) => value + 1)} />
      </div>
    </div>
  );
}

function Scramble() {
  const [run, setRun] = useState(0);
  return (
    <div className="grid w-full gap-4">
      <TextEffect
        key={run}
        effect="scramble"
        speed={18}
        className="font-mono text-2xl font-semibold tracking-widest"
      >
        ACCESS GRANTED
      </TextEffect>
      <div>
        <Replay onClick={() => setRun((value) => value + 1)} />
      </div>
    </div>
  );
}

export function TextEffectShowcase() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Demo
        wide
        title="Rise"
        description="Words fade up out of a blur, one after another, when they scroll into view. by='letter' goes letter by letter, keeping each word whole across lines."
      >
        <Rise />
      </Demo>
      <Demo
        title="Type"
        description="Types itself out behind a caret that blinks once it's done. The rest of the line holds its space, so nothing below moves."
      >
        <Type />
      </Demo>
      <Demo
        title="Scramble"
        description="Each character flickers through random ones and settles, left to right. A monospace font keeps it from jittering."
      >
        <Scramble />
      </Demo>
    </div>
  );
}
