"use client";

import type { StepPattern } from "@eira/ui/components/step-sequencer";
import { useReducedMotionConfig } from "motion/react";
import { useEffect, useRef } from "react";
import { Extruded } from "./blocks";
import type { Hits } from "./hits";
import { type TrackId, tracks } from "./kits";

/** How big a hit of each sound is drawn, in squares, and how far it stands out. */
const shapes: Record<TrackId, { width: number; height: number; depth: number }> = {
  bass: { width: 1.75, height: 1.75, depth: 1 },
  snare: { width: 0.75, height: 1.75, depth: 0.7 },
  open: { width: 0.75, height: 0.35, depth: 0.25 },
  clap: { width: 1.75, height: 0.7, depth: 0.7 },
  under: { width: 0.7, height: 0.7, depth: 0.45 },
};

/**
 * The kit's cover is its beat. The bar reads left to right in two lines of eight, one above the
 * other for each sound, and every hit is a block that's pushed in as it plays.
 */
export function Cover({ pattern, hits }: { pattern: StepPattern; hits: Hits }) {
  const drawing = useRef<SVGSVGElement>(null);
  const reduced = useReducedMotionConfig();

  useEffect(
    () =>
      hits.listen((id, step) => {
        const block = drawing.current?.querySelector(`[data-hit="${id}-${step}"]`);
        const { depth } = shapes[id];
        block?.animate(
          reduced
            ? [{ opacity: 0.5 }, { opacity: 1 }]
            : [{ transform: `translate(${depth}px, ${depth}px)` }, { transform: "none" }],
          { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
        );
      }),
    [hits, reduced],
  );

  const blocks = tracks
    .flatMap(({ id }, row) =>
      (pattern[id] ?? []).flatMap((on, step) =>
        on ? [{ id, step, x: step % 8, y: row + (step >= 8 ? 5 : 0) }] : [],
      ),
    )
    // The nearest go on last.
    .sort((a, b) => a.x + a.y - b.x - b.y);

  return (
    <svg
      ref={drawing}
      role="img"
      aria-label="The beat, drawn as blocks"
      viewBox="-0.75 -0.75 10.5 12.5"
      className="block w-full"
    >
      {blocks.map(({ id, step, x, y }) => {
        const { width, height, depth } = shapes[id];
        const color = `var(--track-${id})`;
        return (
          <g key={`${id}-${step}`} transform={`translate(${x} ${y})`}>
            <g data-hit={`${id}-${step}`}>
              <Extruded
                path={`M0 0H${width}V${height}H0Z`}
                depth={depth}
                front={color}
                right={`color-mix(in oklab, ${color} 45%, black)`}
                under={`color-mix(in oklab, ${color} 25%, black)`}
              />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
