"use client";

import { Button } from "@eira/ui/components/button";
import {
  LimitMeter,
  LimitNotice,
  LockedFeature,
  PlanLimits,
} from "@eira/ui/components/plan-limits";
import { Slider } from "@eira/ui/components/slider";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function Plan() {
  const [pro, setPro] = useState(false);
  return (
    <PlanLimits
      className="max-w-md"
      plan={pro ? "Studio" : "Starter"}
      limits={[
        { id: "projects", label: "Projects", used: 5, max: pro ? 50 : 5 },
        { id: "storage", label: "Storage", used: 8.6, max: pro ? 100 : 10, unit: "GB" },
        { id: "exports", label: "Exports", used: 12, max: pro ? 500 : 40 },
        { id: "guests", label: "Guests", used: 23, max: null },
      ]}
      resets="Exports start again on 1 January."
      action={
        <Button size="sm" variant={pro ? "outline" : "primary"} onClick={() => setPro(!pro)}>
          {pro ? "Back to Starter" : "Move to Studio"}
        </Button>
      }
    />
  );
}

function Notice() {
  const [used, setUsed] = useState(6);
  return (
    <div className="grid w-full max-w-md grid-cols-[minmax(0,1fr)] gap-6">
      <div className="grid gap-3">
        <span className="text-sm font-medium">Seats in use: {used} of 10</span>
        <Slider
          aria-label="Seats in use"
          min={0}
          max={12}
          value={[used]}
          onValueChange={([next = 0]) => setUsed(next)}
        />
      </div>
      <LimitNotice
        label="Seats"
        used={used}
        max={10}
        dismissible
        action={
          <Button size="sm" variant="outline">
            Add seats
          </Button>
        }
      />
    </div>
  );
}

function Adding() {
  const [size, setSize] = useState(2);
  return (
    <div className="grid w-full max-w-md grid-cols-[minmax(0,1fr)] gap-6">
      <LimitMeter label="Storage" used={6.4} max={10} unit="GB" adding={size} />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-auto text-muted-foreground">Size of the upload</span>
        {[0, 1, 2, 5].map((next) => (
          <Button
            key={next}
            size="sm"
            variant={next === size ? "primary" : "outline"}
            aria-pressed={next === size}
            onClick={() => setSize(next)}
          >
            {next === 0 ? "None" : `${next} GB`}
          </Button>
        ))}
      </div>
    </div>
  );
}

// A sample, since anyone can find what's behind the blur.
const sample = [34, 52, 41, 68, 59, 83, 72, 95, 88, 76, 91, 100];

function Locked() {
  const [locked, setLocked] = useState(true);
  return (
    <div className="grid w-full max-w-md gap-4">
      <LockedFeature
        locked={locked}
        title="See how you compare"
        description="Reports over time come with Studio."
        action={
          <Button size="sm" onClick={() => setLocked(false)}>
            Try it for a week
          </Button>
        }
        className="rounded-xl border bg-surface"
      >
        <div className="grid gap-4 p-5">
          <p className="text-sm font-medium">Visits this year</p>
          <div className="flex h-36 items-end gap-2">
            {sample.map((height) => (
              <span
                key={height}
                className="flex-1 rounded-t-sm bg-primary"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        </div>
      </LockedFeature>
      {!locked && (
        <Button
          size="sm"
          variant="ghost"
          className="justify-self-center"
          onClick={() => setLocked(true)}
        >
          Lock it again
        </Button>
      )}
    </div>
  );
}

export function PlanLimitsShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="What's left"
        description="Each limit in numbers and in words, with what needs attention at the top."
      >
        <Plan />
      </Demo>
      <Demo
        title="Speaking up in time"
        description="A LimitNotice stays away until a limit is close. Drag the slider past 8, 10 and beyond."
      >
        <Notice />
      </Demo>
      <Demo
        title="Before you do it"
        description="Pass adding to show what something would take up, before it's done."
      >
        <Adding />
      </Demo>
      <Demo
        title="On another plan"
        description="A LockedFeature gives a glimpse of what's there. Put a sample inside, not real data."
      >
        <Locked />
      </Demo>
    </div>
  );
}
