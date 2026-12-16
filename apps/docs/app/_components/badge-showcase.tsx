"use client";

import { Badge, BadgeCount } from "@eira/ui/components/badge";
import { Button } from "@eira/ui/components/button";
import { Bell, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function CountDemo() {
  const [count, setCount] = useState(3);
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative">
        <Button variant="outline" size="icon" aria-label="Notifications">
          <Bell />
        </Button>
        <BadgeCount
          count={count}
          hideZero
          size="sm"
          variant="destructive"
          label="unread notifications"
          className="absolute -top-1.5 -right-1.5 ring-2 ring-surface"
        />
      </div>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          aria-label="One fewer"
          onClick={() => setCount((c) => Math.max(0, c - 1))}
        >
          <Minus />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          aria-label="One more"
          onClick={() => setCount((c) => c + 1)}
        >
          <Plus />
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setCount(128)}>
          Set to 128
        </Button>
      </div>
    </div>
  );
}

export function BadgeShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Variants"
        description="Soft is a quieter tint of the brand colour, for most labels."
      >
        <Badge>Primary</Badge>
        <Badge variant="soft">Soft</Badge>
        <Badge variant="secondary">Secondary</Badge>
        <Badge variant="outline">Outline</Badge>
        <Badge variant="destructive">Destructive</Badge>
        <Badge size="sm" variant="soft">
          Small
        </Badge>
      </Demo>
      <Demo
        title="Status dots"
        description={'dot="pulse" adds a ring that pulses outwards, for live states.'}
      >
        <Badge variant="soft" dot="pulse">
          Live
        </Badge>
        <Badge variant="outline" dot>
          Draft
        </Badge>
        <Badge variant="destructive" dot="pulse">
          Incident
        </Badge>
      </Demo>
      <Demo
        wide
        title="Counts"
        description="BadgeCount rolls the number up as it grows and down as it shrinks, caps it at 99+, and pops in and out when hideZero is on. Screen readers hear the count with its label."
      >
        <CountDemo />
      </Demo>
    </div>
  );
}
