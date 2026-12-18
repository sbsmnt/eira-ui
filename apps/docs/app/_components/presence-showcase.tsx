"use client";

import { Button } from "@eira/ui/components/button";
import {
  PresenceArea,
  PresenceAvatars,
  type PresenceCursor,
  PresenceFrame,
  type PresencePerson,
  TypingIndicator,
} from "@eira/ui/components/presence";
import { useReducedMotionConfig } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

const people: PresencePerson[] = [
  { id: "ana", color: "oklch(0.55 0.2 20)", name: "Ana Prata", activity: "Editing Evenings" },
  { id: "tom", color: "oklch(0.52 0.2 295)", name: "Tom Reis", activity: "Reading Saturdays" },
  { id: "ines", color: "oklch(0.52 0.12 165)", name: "Inês Luz", activity: "Looking around" },
  { id: "rui", color: "oklch(0.55 0.13 60)", name: "Rui Costa", idle: true },
  { id: "mei", color: "oklch(0.53 0.18 345)", name: "Mei Tanaka", idle: true },
  { id: "omar", color: "oklch(0.53 0.17 255)", name: "Omar Haddad", activity: "Editing Map" },
];

/** Where each person wanders, as places to visit in turn. */
const routes: Record<string, { x: number; y: number; message?: string }[]> = {
  ana: [
    { x: 0.14, y: 0.42 },
    { x: 0.26, y: 0.7 },
    { x: 0.2, y: 0.55, message: "Shall we open later?" },
    { x: 0.2, y: 0.55, message: "Shall we open later?" },
  ],
  tom: [
    { x: 0.48, y: 0.5 },
    { x: 0.56, y: 0.78 },
    { x: 0.44, y: 0.64 },
  ],
  ines: [
    { x: 0.84, y: 0.36 },
    { x: 0.7, y: 0.2 },
    { x: 0.9, y: 0.66 },
    { x: 0.78, y: 0.5 },
  ],
};

/** Stands in for a connection: everyone moves on every second and a half. */
function useCursors(): PresenceCursor[] {
  const reduced = useReducedMotionConfig();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const timer = setInterval(() => setStep((now) => now + 1), 1500);
    return () => clearInterval(timer);
  }, [reduced]);
  return Object.entries(routes).flatMap(([id, route]) => {
    const place = route[step % route.length];
    return place ? [{ id, ...place }] : [];
  });
}

const days = [
  { name: "Weekdays", hours: "10:00 to 18:00", note: "Last entry at 17:15" },
  { name: "Saturdays", hours: "10:00 to 20:00", note: "Talks at 11:00 and 15:00" },
  { name: "Sundays", hours: "11:00 to 17:00", note: "Free for anyone under 12" },
];

function Board() {
  const cursors = useCursors();
  const [following, setFollowing] = useState<string | null>(null);
  return (
    <PresenceArea
      people={people}
      cursors={cursors}
      following={following}
      className="grid gap-5 rounded-xl border bg-background p-5 pt-8 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xl font-semibold tracking-tight">Opening hours</p>
        <PresenceAvatars people={people} following={following} onFollow={setFollowing} />
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        {days.map((day, index) => (
          <PresenceFrame key={day.name} person={index === 0 ? people[0] : null}>
            <div className="grid min-h-32 content-start gap-1 rounded-md border bg-surface p-4 sm:min-h-44">
              <p className="font-medium">{day.name}</p>
              <p className="text-sm tabular-nums">{day.hours}</p>
              <p className="text-sm text-muted-foreground">{day.note}</p>
            </div>
          </PresenceFrame>
        ))}
      </div>
    </PresenceArea>
  );
}

const crowd = people.map(({ activity: _, idle: __, ...person }) => person);

function ComingAndGoing() {
  const [count, setCount] = useState(3);
  return (
    <div className="grid justify-items-center gap-5">
      <PresenceAvatars people={crowd.slice(0, count)} size="md" />
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={count === crowd.length}
          onClick={() => setCount(count + 1)}
        >
          Someone joins
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={count === 0}
          onClick={() => setCount(count - 1)}
        >
          Someone leaves
        </Button>
      </div>
    </div>
  );
}

function YourPointer() {
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const [cursors, setCursors] = useState<PresenceCursor[]>([]);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const waiting = timers.current;
    return () => waiting.forEach(clearTimeout);
  }, []);
  return (
    <div className="grid w-full gap-3">
      <PresenceArea
        people={[{ id: "echo", name: "Your echo" }]}
        cursors={cursors}
        onCursorMove={(next) => {
          setPoint(next);
          // Comes back half a second later, as it would from a slow connection.
          const timer = setTimeout(() => {
            timers.current.delete(timer);
            setCursors(next ? [{ id: "echo", ...next }] : []);
          }, 500);
          timers.current.add(timer);
        }}
        className="grid h-56 place-items-center rounded-xl border border-dashed bg-background px-4 text-center text-sm text-muted-foreground"
      >
        Move your pointer around in here
      </PresenceArea>
      <p className="text-center text-sm text-muted-foreground tabular-nums">
        {point ? `Sending x ${point.x.toFixed(2)}, y ${point.y.toFixed(2)}` : "Nothing to send yet"}
      </p>
    </div>
  );
}

function Typing() {
  const [count, setCount] = useState(1);
  return (
    <div className="grid w-full max-w-sm gap-4">
      <TypingIndicator people={people.slice(0, count)} />
      <div className="flex flex-wrap gap-2">
        {["Nobody", "One", "Two", "Four"].map((name, index) => {
          const size = index === 3 ? 4 : index;
          return (
            <Button
              key={name}
              size="sm"
              variant={count === size ? "secondary" : "ghost"}
              aria-pressed={count === size}
              onClick={() => setCount(size)}
            >
              {name}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

export function PresenceShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="On a page together"
        description="Pointers glide about, and a frame shows what someone is working on. Press an avatar to follow them."
        className="block"
      >
        <Board />
      </Demo>
      <Demo
        title="Coming and going"
        description="Avatars pop in and out, and the rest go in a list. Arrivals are read out by screen readers."
      >
        <ComingAndGoing />
      </Demo>
      <Demo
        title="Sending your pointer"
        description="onCursorMove gives its place as a share of the area, ready to send to everyone else."
      >
        <YourPointer />
      </Demo>
      <Demo
        title="Who's typing"
        description="It keeps its place while nobody is, so the page doesn't jump."
      >
        <Typing />
      </Demo>
    </div>
  );
}
