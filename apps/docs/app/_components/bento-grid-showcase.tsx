"use client";

import { Badge } from "@eira/ui/components/badge";
import { BentoCard, type BentoEffect, BentoGrid } from "@eira/ui/components/bento-grid";
import { Button } from "@eira/ui/components/button";
import { Marquee } from "@eira/ui/components/marquee";
import { cn } from "@eira/ui/lib/utils";
import { Bell, CloudOff, Lock, Moon, Ticket, Zap } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const COLUMNS = 16;
const seats = Array.from({ length: COLUMNS * 8 }, (_, seat) => ({
  seat,
  // A few are taken from the start, and the rest fill from the middle out.
  taken: (seat * 7) % 11 === 0,
  wait: Math.hypot((seat % COLUMNS) - 7.5, Math.floor(seat / COLUMNS) - 3.5) * 45,
}));

function Seats({ active }: { active: boolean }) {
  return (
    <div aria-hidden="true" className="grid grid-cols-16 gap-1.5 p-5 pb-1 sm:gap-2 sm:p-8 sm:pb-2">
      {seats.map(({ seat, taken, wait }) => (
        <span
          key={seat}
          className={cn(
            "aspect-square rounded-t-md rounded-b-xs transition-colors duration-(--duration-slow)",
            taken || active ? "bg-primary" : "bg-muted",
          )}
          style={{ transitionDelay: `${wait}ms` }}
        />
      ))}
    </div>
  );
}

const notes = ["Doors open at seven", "Your seats are ready", "Two friends are coming"];

function Reminders({ active }: { active: boolean }) {
  return (
    <div aria-hidden="true" className="relative mx-5 mt-6 h-28">
      {notes.map((note, index) => (
        <motion.div
          key={note}
          initial={false}
          animate={{ y: index * (active ? 38 : 10), scale: active ? 1 : 1 - index * 0.06 }}
          transition={{ type: "spring", stiffness: 300, damping: 24 }}
          style={{ zIndex: notes.length - index }}
          className="absolute inset-x-0 flex h-9 items-center gap-2 rounded-lg border bg-surface px-3 text-xs shadow-sm"
        >
          <Bell className="size-3.5 shrink-0 text-primary" />
          <span className="truncate">{note}</span>
        </motion.div>
      ))}
    </div>
  );
}

function Offline({ active }: { active: boolean }) {
  return (
    <div aria-hidden="true" className="grid place-items-center pt-6">
      <div className="relative grid size-20 place-items-center rounded-full bg-muted">
        <motion.span
          initial={false}
          animate={{ scale: active ? 1.5 : 1, opacity: active ? 0 : 0.5 }}
          transition={{ duration: 0.9, repeat: active ? Number.POSITIVE_INFINITY : 0 }}
          className="absolute inset-0 rounded-full border-2 border-primary"
        />
        <CloudOff className="size-8 text-primary" />
      </div>
    </div>
  );
}

const films = [
  "The long tide",
  "Paper lanterns",
  "North of here",
  "A quiet engine",
  "Salt",
  "Orla",
];

function Films() {
  return (
    <Marquee label="Films this month" className="pt-6" gap="0.75rem">
      {films.map((film) => (
        <Badge key={film} variant="outline" className="px-4 py-2 text-sm">
          {film}
        </Badge>
      ))}
    </Marquee>
  );
}

function Features() {
  return (
    <BentoGrid reveal>
      <BentoCard
        colSpan={2}
        rowSpan={2}
        title="Every seat, live"
        description="Watch the room fill up as people book. Point at it to sell the lot."
        href="#seats"
      >
        {({ active }) => <Seats active={active} />}
      </BentoCard>
      <BentoCard title="Gentle reminders" description="One the day before, and one at the door.">
        {({ active }) => <Reminders active={active} />}
      </BentoCard>
      <BentoCard title="Works offline" description="Tickets open without a signal.">
        {({ active }) => <Offline active={active} />}
      </BentoCard>
      <BentoCard
        colSpan={3}
        title="Something on every night"
        description="Six films a month, chosen by the people who come."
        action={<Button size="sm">See what's on</Button>}
      >
        <Films />
      </BentoCard>
    </BentoGrid>
  );
}

const effects: BentoEffect[] = ["glow", "tilt", "lift", "none"];

function Effects() {
  const [effect, setEffect] = useState<BentoEffect>("tilt");
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <div className="flex flex-wrap gap-2">
        {effects.map((name) => (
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
      <BentoGrid columns={4} rowHeight="10rem" effect={effect}>
        <BentoCard icon={<Zap />} title="Quick" description="Booked in three taps." />
        <BentoCard icon={<Lock />} title="Private" description="We don't sell your details." />
        <BentoCard
          colSpan={2}
          icon={<Ticket />}
          title="One ticket for everyone"
          description="Book for the whole group, and send each person theirs."
        />
      </BentoGrid>
    </div>
  );
}

function Pictures() {
  return (
    <BentoGrid columns={2} rowHeight="18rem">
      <BentoCard
        picture="behind"
        title="After dark"
        description="Fill the card, and the words sit on top."
        icon={<Moon />}
        className="dark border-transparent"
      >
        <div className="size-full bg-linear-to-b from-indigo-950 via-indigo-900 to-slate-950" />
      </BentoCard>
      <BentoCard
        picture="bottom"
        title="Words first"
        description="Or put the picture underneath, running off the edge."
      >
        <div className="mx-5 mt-2 -mb-px flex-1 rounded-t-lg bg-linear-to-br from-primary/60 to-primary/10" />
      </BentoCard>
    </BentoGrid>
  );
}

export function BentoGridShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="What it can do"
        description="Pictures that come to life when you point at their card, and a light that follows along."
        className="block"
      >
        <Features />
      </Demo>
      <Demo
        title="What the pointer does"
        description="Four effects, on cards with nothing but words."
        className="block"
      >
        <Effects />
      </Demo>
      <Demo
        title="Where the picture goes"
        description="Above the words, below them, or behind them."
        className="block"
      >
        <Pictures />
      </Demo>
    </div>
  );
}
