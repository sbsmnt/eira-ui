"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@eira/ui/components/accordion";
import { AnnouncementBanner } from "@eira/ui/components/announcement-banner";
import { AuroraBackground } from "@eira/ui/components/aurora-background";
import { Avatar, AvatarFallback, AvatarGroup } from "@eira/ui/components/avatar";
import { Button } from "@eira/ui/components/button";
import { GridBackground } from "@eira/ui/components/grid-background";
import { ListFeed, ListItem } from "@eira/ui/components/list";
import { MagneticButton } from "@eira/ui/components/magnetic-button";
import { Marquee } from "@eira/ui/components/marquee";
import { type PricingPlan, PricingTable } from "@eira/ui/components/pricing-table";
import { ScrollReveal, ScrollRevealGroup } from "@eira/ui/components/scroll-reveal";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@eira/ui/components/sheet";
import { Skeleton } from "@eira/ui/components/skeleton";
import { Switch } from "@eira/ui/components/switch";
import { TextEffect } from "@eira/ui/components/text-effect";
import { cn } from "@eira/ui/lib/utils";
import { ArrowRight, CalendarHeart, Menu, MoonStar, Pause, Play } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

const Week = dynamic(() => import("./week"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-none" />,
});

const links = [
  { href: "#why", label: "Why Wren" },
  { href: "#pricing", label: "Pricing" },
  { href: "#questions", label: "Questions" },
];

function Logo() {
  return (
    <a
      href="#top"
      className="flex items-center gap-2 rounded-sm font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
        <CalendarHeart className="size-4.5" />
      </span>
      Wren
    </a>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-20 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Logo />
        <nav aria-label="Main" className="hidden gap-1 text-sm md:flex">
          {links.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              className="rounded-md px-3 py-2 text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild size="sm">
            <a href="#pricing">Start for free</a>
          </Button>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Menu" className="md:hidden">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Wren</SheetTitle>
                <SheetDescription className="sr-only">The parts of this page.</SheetDescription>
              </SheetHeader>
              <SheetBody>
                <nav aria-label="Menu" className="grid">
                  {links.map(({ href, label }) => (
                    <SheetClose asChild key={href}>
                      <a
                        href={href}
                        className="rounded-md py-3 text-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {label}
                      </a>
                    </SheetClose>
                  ))}
                </nav>
              </SheetBody>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

// ——— The first screen —————————————————————————————————————————————————————

const team = ["Ana Prata", "Tom Becker", "Mina Solberg", "Leo Marchand", "Nora Lind", "Joao Reis"];

function Hero({ still }: { still: boolean }) {
  return (
    <AuroraBackground
      paused={still}
      intensity={0.35}
      className="border-b px-6 pt-20 pb-16 sm:pt-28"
    >
      <div className="mx-auto grid max-w-3xl justify-items-center gap-6 text-center">
        <TextEffect
          as="h1"
          trigger="mount"
          className="text-5xl font-semibold tracking-tight text-balance sm:text-6xl"
        >
          The week, without the mess
        </TextEffect>
        <p className="max-w-xl text-lg text-pretty text-muted-foreground">
          Wren is a shared calendar for small teams. See who's around, find a good time and leave
          room for the actual work.
        </p>
        <MagneticButton
          size="lg"
          className="rounded-full px-8"
          onClick={() => document.getElementById("pricing")?.scrollIntoView()}
        >
          Start for free <ArrowRight />
        </MagneticButton>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <AvatarGroup size="sm" max={4}>
            {team.map((name) => (
              <Avatar key={name}>
                <AvatarFallback name={name} />
              </Avatar>
            ))}
          </AvatarGroup>
          Made for teams of 2 to 30
        </div>
      </div>
      <ScrollReveal effect="rise" amount={0.1} className="mx-auto mt-16 max-w-5xl">
        <div className="h-136 overflow-hidden rounded-2xl border bg-surface shadow-2xl">
          <Week />
        </div>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Go on, drag something to another day.
        </p>
      </ScrollReveal>
    </AuroraBackground>
  );
}

// ——— Why ——————————————————————————————————————————————————————————————————

function Feature({
  title,
  text,
  className,
  children,
}: {
  title: string;
  text: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <ScrollReveal
      as="li"
      className={cn(
        "flex flex-col justify-between gap-8 overflow-hidden rounded-2xl border bg-surface p-6",
        className,
      )}
    >
      <div>
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="mt-1 text-pretty text-muted-foreground">{text}</p>
      </div>
      {children}
    </ScrollReveal>
  );
}

const changes = [
  { id: "a", name: "Ana Prata", what: "moved lunch to 13:00" },
  { id: "b", name: "Tom Becker", what: "is working from the train" },
  { id: "c", name: "Mina Solberg", what: "found a time for the demo" },
  { id: "d", name: "Leo Marchand", what: "will be back on Thursday" },
  { id: "e", name: "Nora Lind", what: "added cake to Friday" },
];

const habits = [
  { id: "mornings", label: "Keep mornings free", on: true },
  { id: "gaps", label: "Ten minutes between meetings", on: true },
  { id: "fridays", label: "No meetings on Friday", on: false },
];

const free = [0.2, 0.5, 0.3, 0.9, 1, 0.6, 0.3, 0.8, 0.4];

function Why({ still }: { still: boolean }) {
  return (
    <section id="why" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-24">
      <ScrollReveal className="max-w-2xl">
        <h2 className="text-4xl font-semibold tracking-tight text-balance">
          Less time planning, more time for the plan
        </h2>
      </ScrollReveal>
      <ul className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <ScrollRevealGroup>
          <Feature
            title="Finds the good times"
            text="Wren looks at everyone's week and lights up the hours that suit you all."
            className="lg:col-span-2"
          >
            <div aria-hidden="true">
              <div className="flex h-28 items-end gap-2">
                {free.map((share, at) => (
                  <div
                    // biome-ignore lint/suspicious/noArrayIndexKey: the hours never change places
                    key={at}
                    className={cn(
                      "flex-1 rounded-md",
                      share === 1 ? "bg-primary" : share > 0.7 ? "bg-primary/45" : "bg-muted",
                    )}
                    style={{ height: `${share * 100}%` }}
                  />
                ))}
              </div>
              <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                <span>9:00</span>
                <span className="font-medium text-foreground">13:00 suits everyone</span>
                <span>17:00</span>
              </div>
            </div>
          </Feature>
          <Feature title="Looks after quiet time" text="Decide once, and it keeps the space clear.">
            <div className="grid gap-4">
              {habits.map(({ id, label, on }) => (
                <label
                  key={id}
                  htmlFor={id}
                  className="flex cursor-pointer items-center justify-between gap-4 text-sm"
                >
                  {label} <Switch id={id} defaultChecked={on} />
                </label>
              ))}
            </div>
          </Feature>
          <Feature
            title="Switches off when you do"
            text="After six, it saves the news for tomorrow."
          >
            <div className="flex items-center gap-4 rounded-xl bg-muted p-4 text-sm">
              <MoonStar className="size-5 shrink-0 text-primary" />
              <p>
                <span className="font-medium">Three things can wait.</span>{" "}
                <span className="text-muted-foreground">See you at 9:00.</span>
              </p>
            </div>
          </Feature>
          <Feature
            title="Everyone knows, nobody asks"
            text="Changes reach the whole team as they happen."
            className="lg:col-span-2"
          >
            <ListFeed
              aria-label="Latest changes"
              max={3}
              interval={2.5}
              paused={still}
              className="h-42"
            >
              {changes.map(({ id, name, what }) => (
                <ListItem
                  key={id}
                  effect="pop"
                  contentClassName="flex items-center gap-3 py-2.5 text-sm"
                >
                  <Avatar size="sm">
                    <AvatarFallback name={name} />
                  </Avatar>
                  <p>
                    <span className="font-medium">{name}</span>{" "}
                    <span className="text-muted-foreground">{what}</span>
                  </p>
                </ListItem>
              ))}
            </ListFeed>
          </Feature>
        </ScrollRevealGroup>
      </ul>
    </section>
  );
}

// ——— Words ————————————————————————————————————————————————————————————————

const quotes = [
  { name: "Elena Conti", role: "Bakery, Turin", text: "We stopped asking who's in on Tuesday." },
  { name: "Pavel Novak", role: "Studio, Brno", text: "My mornings are mine again." },
  {
    name: "Aisha Karim",
    role: "Clinic, Leeds",
    text: "It took five minutes to set up. I timed it.",
  },
  {
    name: "Ines Duarte",
    role: "Bookshop, Porto",
    text: "Even the one who hates calendars uses it.",
  },
  { name: "Sam Okoro", role: "Workshop, Cork", text: "Two meetings a week, down from nine." },
];

function Words({ still }: { still: boolean }) {
  return (
    <section aria-label="What teams say" className="border-y bg-muted/40 py-16">
      <Marquee label="What teams say" paused={still} speed={30}>
        {quotes.map(({ name, role, text }) => (
          <figure
            key={name}
            className="flex h-44 w-80 flex-col gap-6 rounded-2xl border bg-surface p-6"
          >
            <blockquote className="flex-1 text-lg text-pretty">“{text}”</blockquote>
            <figcaption className="flex items-center gap-3 text-sm">
              <Avatar size="sm">
                <AvatarFallback name={name} />
              </Avatar>
              <span className="grid">
                <span className="font-medium">{name}</span>
                <span className="text-muted-foreground">{role}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </Marquee>
    </section>
  );
}

// ——— Pricing and questions ————————————————————————————————————————————————

const plans: PricingPlan[] = [
  {
    id: "pair",
    name: "Pair",
    description: "For two people and a plan.",
    price: 0,
    action: "Start for free",
    features: ["2 people", "One calendar", { label: "Finds good times", included: false }],
  },
  {
    id: "team",
    name: "Team",
    description: "For everyone in the room.",
    price: { monthly: 18, yearly: 180 },
    highlighted: true,
    badge: "Most popular",
    features: ["Up to 12 people", "Any number of calendars", "Finds good times", "Quiet time"],
  },
  {
    id: "house",
    name: "House",
    description: "For several teams under one roof.",
    price: { monthly: 39, yearly: 390 },
    features: ["Up to 30 people", "Everything in Team", "Rooms and equipment", "Help by phone"],
  },
];

const questions = [
  {
    id: "move",
    title: "Can I bring my old calendar?",
    text: "Yes. Connect it once, and your events come along. Changes go both ways for as long as you like.",
  },
  {
    id: "size",
    title: "What if there are more than 30 of us?",
    text: "Then something bigger will suit you better. Wren stays small on purpose.",
  },
  {
    id: "stop",
    title: "What happens if I stop paying?",
    text: "You go back to the free plan. Nothing is deleted, and you can take a copy with you at any time.",
  },
  {
    id: "private",
    title: "Who can see my events?",
    text: "Only your team, and only the ones you share. For the rest, they just see that you're busy.",
  },
];

function Pricing() {
  const [picked, setPicked] = useState("");
  return (
    <section id="pricing" className="mx-auto max-w-5xl scroll-mt-20 px-6 py-24">
      <ScrollReveal className="mb-10 text-center">
        <h2 className="text-4xl font-semibold tracking-tight">One price for the whole team</h2>
        <p className="mt-3 text-muted-foreground">Not for each person. Invite everyone.</p>
      </ScrollReveal>
      <PricingTable
        plans={plans}
        currency="EUR"
        defaultPeriod="yearly"
        onSelect={({ name }) => setPicked(name)}
      />
      <p role="status" className="mt-4 min-h-5 text-center text-sm text-muted-foreground">
        {picked && `You picked ${picked}. This is an example, so there's nothing to pay.`}
      </p>
    </section>
  );
}

function Questions() {
  return (
    <section
      id="questions"
      className="mx-auto grid max-w-5xl scroll-mt-20 gap-8 px-6 pb-24 md:grid-cols-[1fr_2fr]"
    >
      <h2 className="text-3xl font-semibold tracking-tight">Good questions</h2>
      <Accordion type="single" collapsible defaultValue="move">
        {questions.map(({ id, title, text }) => (
          <AccordionItem key={id} value={id}>
            <AccordionTrigger>{title}</AccordionTrigger>
            <AccordionContent>{text}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

function LastCall({ still }: { still: boolean }) {
  return (
    <GridBackground fade="center" beams={6} paused={still} className="border-t px-6 py-28">
      <ScrollReveal
        effect="zoom"
        className="mx-auto grid max-w-2xl justify-items-center gap-6 text-center"
      >
        <h2 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Next week could look like this
        </h2>
        <MagneticButton
          size="lg"
          className="rounded-full px-8"
          onClick={() => document.getElementById("pricing")?.scrollIntoView()}
        >
          Start for free <ArrowRight />
        </MagneticButton>
      </ScrollReveal>
    </GridBackground>
  );
}

export function Landing() {
  // One switch for everything that moves by itself.
  const [still, setStill] = useState(false);
  return (
    <div id="top" className="bg-background">
      <AnnouncementBanner>
        Wren now speaks Portuguese. <a href="#why">See what it does</a>
      </AnnouncementBanner>
      <Header />
      <main>
        <Hero still={still} />
        <Why still={still} />
        <Words still={still} />
        <Pricing />
        <Questions />
        <LastCall still={still} />
      </main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
          <p>Wren isn't a real company. It's an example made with Eira.</p>
          <Button variant="ghost" size="sm" onClick={() => setStill(!still)}>
            {still ? <Play /> : <Pause />} {still ? "Play animations" : "Pause animations"}
          </Button>
        </div>
      </footer>
    </div>
  );
}
