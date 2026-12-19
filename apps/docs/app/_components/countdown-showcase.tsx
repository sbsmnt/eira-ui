"use client";

import { Button } from "@eira/ui/components/button";
import { confetti, prefersReducedMotion } from "@eira/ui/components/confetti";
import { Countdown, type CountdownProps, useCountdown } from "@eira/ui/components/countdown";
import { useEffect, useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

const HOUR = 60 * 60 * 1000;

/** Some time from now, so these never run out. Yours would be a date, like the one on your poster. */
function useLater(ms: number) {
  const [time, setTime] = useState<number | null>(null);
  useEffect(() => setTime(Date.now() + ms), [ms]);
  return time;
}

const looks = ["flip", "roll", "rings", "text"] as const;

function Looks() {
  const [variant, setVariant] = useState<CountdownProps["variant"]>("flip");
  const opening = useLater(12 * 24 * HOUR + 7 * HOUR + 42 * 60 * 1000);
  return (
    <div className="grid justify-items-center gap-8">
      <div className="grid min-h-32 place-items-center">
        {opening && (
          <Countdown
            key={variant}
            to={opening}
            from={opening - 30 * 24 * HOUR}
            variant={variant}
            label="Doors open in"
            className="sm:text-lg"
          />
        )}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {looks.map((look) => (
          <Button
            key={look}
            size="sm"
            className="capitalize"
            variant={look === variant ? "primary" : "outline"}
            aria-pressed={look === variant}
            onClick={() => setVariant(look)}
          >
            {look}
          </Button>
        ))}
      </div>
    </div>
  );
}

function Ending() {
  const [end, setEnd] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} className="grid w-full min-h-40 place-items-center gap-6">
      {end === null ? (
        <p className="text-sm text-muted-foreground">Twelve seconds. Ready?</p>
      ) : (
        <Countdown
          key={end}
          to={end}
          units={["seconds"]}
          size="lg"
          onEnd={() => {
            if (box.current && !prefersReducedMotion()) confetti({ origin: box.current });
          }}
        >
          <p className="text-3xl font-semibold tracking-tight">The doors are open</p>
        </Countdown>
      )}
      <Button size="sm" variant="outline" onClick={() => setEnd(Date.now() + 12_000)}>
        {end === null ? "Start" : "Again"}
      </Button>
    </div>
  );
}

function Offer() {
  const end = useLater(5 * HOUR + 12 * 60 * 1000);
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-4 rounded-xl border bg-muted/40 p-5">
      <div className="grid gap-1">
        <p className="font-medium">Early tickets</p>
        <p className="text-sm text-muted-foreground">Two for the price of one, until tonight.</p>
      </div>
      {end && <Countdown to={end} variant="text" size="sm" trim label="The offer ends in" />}
    </div>
  );
}

function Languages() {
  const end = useLater(3 * 24 * HOUR + 4 * HOUR);
  return (
    <div className="flex w-full flex-wrap justify-around gap-8">
      {["pt-PT", "de", "ja"].map(
        (locale) =>
          end && (
            <Countdown
              key={locale}
              to={end}
              lang={locale}
              locale={locale}
              variant="roll"
              size="sm"
              units={["days", "hours", "minutes"]}
            />
          ),
      )}
    </div>
  );
}

function Own() {
  const end = useLater(2 * 60 * 1000);
  return end ? <Bar end={end} /> : null;
}

function Bar({ end }: { end: number }) {
  const { left } = useCountdown(end);
  return (
    <div className="grid w-full max-w-md gap-2 text-sm">
      <div className="flex justify-between">
        <span>We're holding your seats</span>
        <span className="tabular-nums text-muted-foreground">
          {left === null ? "–" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full origin-left rounded-full bg-primary transition-transform duration-1000 ease-linear"
          style={{ transform: `scaleX(${(left ?? 120) / 120})` }}
        />
      </div>
    </div>
  );
}

export function CountdownShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo title="Four looks" description="Flip cards, rolling digits, rings and plain text.">
        <Looks />
      </Demo>
      <Demo
        title="When the time comes"
        description="The last ten seconds change colour, then what's inside takes over. onEnd is where the confetti comes from."
      >
        <Ending />
      </Demo>
      <Demo title="In a line" description="With trim, days and hours go once there are none left.">
        <Offer />
      </Demo>
      <Demo
        title="In other languages"
        description="Set locale and the units are named for you. Here without seconds."
      >
        <Languages />
      </Demo>
      <Demo title="Your own" description="useCountdown gives you the numbers, and you draw them.">
        <Own />
      </Demo>
    </div>
  );
}
