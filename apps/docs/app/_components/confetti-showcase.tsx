"use client";

import { Button } from "@eira/ui/components/button";
import { Checkbox } from "@eira/ui/components/checkbox";
import { ConfettiButton, confetti, prefersReducedMotion } from "@eira/ui/components/confetti";
import { Label } from "@eira/ui/components/label";
import { PartyPopper } from "lucide-react";
import { useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

const steps = ["Create a project", "Invite your team", "Connect a domain"];

function Checklist() {
  const [done, setDone] = useState<string[]>([]);
  const card = useRef<HTMLDivElement>(null);
  const finished = done.length === steps.length;

  const toggle = (step: string, checked: boolean) => {
    const next = checked ? [...done, step] : done.filter((each) => each !== step);
    setDone(next);
    // Celebrate the moment the last step is ticked.
    if (next.length === steps.length && card.current && !prefersReducedMotion())
      void confetti({ origin: card.current, spread: 100, count: 120 });
  };

  return (
    <div ref={card} className="grid w-full max-w-xs gap-3 rounded-lg border bg-surface p-4">
      <p className="text-sm font-medium">
        {finished ? "You're all set up!" : `Getting started · ${done.length} of ${steps.length}`}
      </p>
      {steps.map((step) => (
        <div key={step} className="flex items-center gap-2">
          <Checkbox
            id={`step-${step}`}
            checked={done.includes(step)}
            onCheckedChange={(checked) => toggle(step, checked === true)}
          />
          <Label htmlFor={`step-${step}`}>{step}</Label>
        </div>
      ))}
    </div>
  );
}

export function ConfettiShowcase() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Demo
        title="From a button"
        description="ConfettiButton bursts from itself when clicked. confetti() can burst from any element or point, in any direction: the second rains down from the top of the window."
      >
        <div className="flex flex-wrap gap-3">
          <ConfettiButton>
            <PartyPopper aria-hidden="true" />
            Celebrate
          </ConfettiButton>
          <Button
            variant="outline"
            onClick={() => {
              if (!prefersReducedMotion())
                void confetti({
                  origin: { x: 0.5, y: -0.05 },
                  angle: 270,
                  spread: 160,
                  count: 160,
                  velocity: 8,
                });
            }}
          >
            Rain from the top
          </Button>
        </div>
      </Demo>
      <Demo
        title="On finishing"
        description="Tick the last step to celebrate. Nothing flies for people who ask for reduced motion."
      >
        <Checklist />
      </Demo>
    </div>
  );
}
