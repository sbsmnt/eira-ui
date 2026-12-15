"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's heart. default: beats · fill: fills in, like a like. */
export const Heart = createAnimatedIcon("heart", ["default", "fill"], () => (
  <IconPart
    d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"
    fill="currentColor"
    rest={{ fillOpacity: 0 }}
    motions={{
      default: ({ loop }) => ({
        scale: [1, 1.18, 1, 1.12, 1],
        transition: play(loop, 0.8, {}, 0.4),
      }),
      fill: {
        fillOpacity: 1,
        scale: [1, 1.25, 1],
        transition: { scale: { duration: 0.4 }, fillOpacity: { duration: 0.15 } },
      },
    }}
  />
));
