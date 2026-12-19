"use client";

import { Button } from "@eira/ui/components/button";
import { type Testimonial, Testimonials } from "@eira/ui/components/testimonials";
import { Pause, Play } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

// Made up for this page. Use real ones, from people who said you could.
const people: Testimonial[] = [
  {
    id: "ana",
    quote: (
      <>
        We filled the room <mark>three weeks early</mark>, and nobody had to pick up the phone.
      </>
    ),
    name: "Ana Prata",
    role: "Owner, Harbour Cinema",
    rating: 5,
  },
  {
    id: "tom",
    quote: "It does what it says. I'd forgotten software could.",
    name: "Tom Reis",
    role: "Baker, Crumb",
    rating: 4.5,
  },
  {
    id: "mei",
    quote: (
      <>
        I was ready to spend the weekend moving everything over. <mark>It took one coffee.</mark> My
        team noticed on Monday only because the old system had stopped sending them emails.
      </>
    ),
    name: "Mei Tanaka",
    role: "Runs Fern Studio",
    rating: 5,
  },
  {
    id: "omar",
    quote: (
      <>
        Our regulars are in their eighties and <mark>they book by themselves now.</mark>
      </>
    ),
    name: "Omar Haddad",
    role: "Lantern Theatre",
    rating: 5,
  },
  {
    id: "ines",
    quote:
      "I asked for one small change on a Tuesday. It was there on Thursday, with a note to say thank you.",
    name: "Inês Luz",
    role: "Tidal Swimming Club",
  },
  {
    id: "rui",
    quote: "The quiet one in the corner that never breaks.",
    name: "Rui Costa",
    role: "Quarry Climbing",
    rating: 4,
  },
  {
    id: "sofia",
    quote:
      "We run four small places with different hours, prices and rules. This is the first thing that let each of them stay as they are.",
    name: "Sofia Marsh",
    role: "Northwind Hostels",
    rating: 5,
  },
  {
    id: "leo",
    quote: "My only complaint is that I didn't start sooner.",
    name: "Leo Okafor",
    role: "Meadow Festival",
    rating: 4.5,
  },
];

function Packed() {
  return <Testimonials label="What people say" testimonials={people} limit={6} />;
}

function Spotlight() {
  return (
    <Testimonials
      label="What a few people say"
      layout="spotlight"
      testimonials={people.slice(0, 4)}
      every={6}
    />
  );
}

function Rows() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <Testimonials
        label="What people say, in rows"
        layout="rows"
        testimonials={people}
        paused={paused}
      />
      <Button
        size="sm"
        variant="outline"
        className="justify-self-center"
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play /> : <Pause />}
        {paused ? "Carry on" : "Pause"}
      </Button>
    </div>
  );
}

function Wall() {
  return (
    <Testimonials
      label="What people say, on a wall"
      layout="wall"
      testimonials={people}
      height="28rem"
    />
  );
}

export function TestimonialsShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Packed together"
        description="Quotes of any length, in as many columns as fit, with the rest behind a button."
        className="block"
      >
        <Packed />
      </Demo>
      <Demo
        title="One at a time"
        description="The ring shows when the next one comes. Choose a face and it stays."
        className="block"
      >
        <Spotlight />
      </Demo>
      <Demo
        title="Scrolling rows"
        description="Each row goes the other way, and stops when you point at it."
        className="block"
      >
        <Rows />
      </Demo>
      <Demo
        title="A moving wall"
        description="Columns that drift up and down, one to three of them depending on the room."
        className="block"
      >
        <Wall />
      </Demo>
    </div>
  );
}
