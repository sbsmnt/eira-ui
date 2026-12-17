"use client";

import { Compare } from "@eira/ui/components/compare";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

/** A drawn landscape, so the demo needs no photos. */
function Scene({ graded }: { graded: boolean }) {
  return (
    <svg
      viewBox="0 0 640 360"
      role="img"
      aria-label={graded ? "Graded landscape" : "Ungraded landscape"}
      className="block size-full"
      style={graded ? undefined : { filter: "grayscale(0.85) contrast(0.8) brightness(1.05)" }}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`sky-${graded}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f97316" />
          <stop offset="0.55" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#fde68a" />
        </linearGradient>
        <linearGradient id={`lake-${graded}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0ea5e9" />
          <stop offset="1" stopColor="#1e3a8a" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill={`url(#sky-${graded})`} />
      <circle cx="470" cy="120" r="46" fill="#fff7ed" opacity="0.9" />
      <path
        d="M0 230 L120 120 L210 200 L320 90 L450 210 L540 150 L640 220 V360 H0Z"
        fill="#7c3aed"
      />
      <path
        d="M0 260 L90 200 L190 250 L300 170 L420 250 L520 210 L640 260 V360 H0Z"
        fill="#4c1d95"
      />
      <rect y="268" width="640" height="92" fill={`url(#lake-${graded})`} />
      <path d="M0 268 H640" stroke="#bae6fd" strokeWidth="2" opacity="0.6" />
      <path
        d="M60 300 H180 M250 318 H400 M460 296 H590"
        stroke="#e0f2fe"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.5"
      />
    </svg>
  );
}

function Grade() {
  const [value, setValue] = useState(50);
  return (
    <div className="grid w-full gap-2">
      <Compare
        label="Colour grade"
        value={value}
        onValueChange={setValue}
        before={<Scene graded={false} />}
        after={<Scene graded />}
        beforeLabel="Raw"
        afterLabel="Graded"
        className="aspect-video w-full"
      />
      <p className="text-sm text-muted-foreground tabular-nums">{Math.round(value)}% raw</p>
    </div>
  );
}

/** The same card, before and after a redesign. */
function OldCard() {
  return (
    <div className="grid size-full place-items-center bg-neutral-200 p-6 font-serif text-neutral-800">
      <div className="w-full max-w-64 border border-neutral-400 bg-white p-3">
        <p className="text-sm font-bold underline">Monthly revenue</p>
        <p className="mt-1 text-2xl">€48,210</p>
        <p className="text-xs">+12% vs last month</p>
        <button
          type="button"
          tabIndex={-1}
          className="mt-2 border border-neutral-500 bg-neutral-100 px-2 text-xs"
        >
          View report
        </button>
      </div>
    </div>
  );
}

function NewCard() {
  return (
    <div className="grid size-full place-items-center bg-muted p-6">
      <div className="w-full max-w-64 rounded-xl border bg-card p-4 shadow-sm">
        <p className="text-sm text-muted-foreground">Monthly revenue</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums">€48,210</p>
        <p className="mt-1 inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          +12% vs last month
        </p>
        <span className="mt-3 flex h-8 items-center justify-center rounded-md bg-primary text-xs font-medium text-primary-foreground">
          View report
        </span>
      </div>
    </div>
  );
}

export function CompareShowcase() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Demo
        wide
        title="Drag to compare"
        description="Drag anywhere in it, or click to spring the line over. The handle is a slider: arrow keys move it, Shift moves it further, Home and End go to the edges."
      >
        <Grade />
      </Demo>
      <Demo
        title="Vertical"
        description="orientation='vertical' wipes from top to bottom. Here the corner labels are renamed."
      >
        <Compare
          label="Card redesign"
          orientation="vertical"
          defaultValue={45}
          before={<OldCard />}
          after={<NewCard />}
          beforeLabel="v1"
          afterLabel="v2"
          className="h-64 w-full"
        />
      </Demo>
      <Demo
        title="Follow the pointer"
        description="With hover, the line tracks a mouse without a press. Touch and the keyboard work as before."
      >
        <Compare
          label="Hover to compare"
          hover
          before={<Scene graded={false} />}
          after={<Scene graded />}
          className="h-64 w-full"
        />
      </Demo>
    </div>
  );
}
