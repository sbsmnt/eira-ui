"use client";

import { Rating } from "@eira/ui/components/rating";
import { Heart } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const feedback = ["", "Not for me", "It was okay", "Pretty good", "Really good", "Loved it"];

function RateRecipe() {
  const [score, setScore] = useState(0);
  return (
    <div className="grid gap-3">
      <p className="text-sm font-medium">How was the lemon risotto?</p>
      <Rating label="Rate the lemon risotto" size="lg" value={score} onValueChange={setScore} />
      <p className="h-5 text-sm text-muted-foreground" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={score}
            className="inline-block"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
          >
            {score ? feedback[score] : "Tap a star. Tap it again to clear."}
          </motion.span>
        </AnimatePresence>
      </p>
    </div>
  );
}

const reviews = [
  { stars: 5, count: 128 },
  { stars: 4, count: 46 },
  { stars: 3, count: 12 },
  { stars: 2, count: 4 },
  { stars: 1, count: 3 },
];

function Summary() {
  const total = reviews.reduce((sum, row) => sum + row.count, 0);
  const average = reviews.reduce((sum, row) => sum + row.stars * row.count, 0) / total;
  const shown = Math.round(average * 2) / 2;
  return (
    <div className="grid w-full gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-8">
      <div className="grid justify-items-start gap-1">
        <p className="text-4xl font-semibold tabular-nums">{average.toFixed(1)}</p>
        <Rating label="Average rating" value={shown} step={0.5} readOnly />
        <p className="text-sm text-muted-foreground">{total} reviews</p>
      </div>
      <ul className="grid gap-1.5" aria-label="Reviews by score">
        {reviews.map((row) => (
          <li key={row.stars} className="flex items-center gap-3 text-sm">
            <span className="w-3 text-muted-foreground tabular-nums">{row.stars}</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-amber-400"
                style={{ width: `${(row.count / total) * 100}%` }}
              />
            </span>
            <span className="w-8 text-right text-muted-foreground tabular-nums">{row.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Halves() {
  const [score, setScore] = useState(3.5);
  return (
    <div className="grid gap-2">
      <Rating label="Rate in halves" step={0.5} value={score} onValueChange={setScore} />
      <p className="text-sm text-muted-foreground tabular-nums">{score} out of 5</p>
    </div>
  );
}

export function RatingShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Rate something"
        description="Hovering previews the score. Picking one pops the stars up to it, one after another."
        className="block"
      >
        <RateRecipe />
      </Demo>
      <Demo
        title="Half stars"
        description="step={0.5}: the left half of a star gives a half. Arrow keys move by a half too."
        className="block"
      >
        <Halves />
      </Demo>
      <Demo
        title="A review summary"
        description="readOnly shows a score without taking input; screen readers hear it as one image, “Average rating: 4.5 out of 5 stars”."
        wide
        className="block"
      >
        <Summary />
      </Demo>
      <Demo
        title="Sizes, icons and states"
        description="Small, medium and large; any icon, recoloured with --rating; and disabled."
        wide
        className="grid items-start gap-4 sm:grid-cols-2"
      >
        <div className="grid gap-3">
          <Rating label="Small" size="sm" defaultValue={4} />
          <Rating label="Medium" defaultValue={4} />
          <Rating label="Large" size="lg" defaultValue={4} />
        </div>
        <div className="grid content-start gap-3">
          <Rating
            label="Favourite"
            max={3}
            defaultValue={2}
            icon={<Heart fill="currentColor" />}
            className="[--rating:var(--color-rose-500)]"
          />
          <Rating label="Disabled" defaultValue={3} disabled />
        </div>
      </Demo>
    </div>
  );
}
