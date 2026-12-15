"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's bell. default: swings from the top · ring: rings quickly. */
export const Bell = createAnimatedIcon("bell", ["default", "ring"], () => (
  <IconPart
    as="g"
    style={{ originX: 0.5, originY: 0 }}
    motions={{
      default: ({ loop }) => ({ rotate: [0, -14, 11, -7, 4, 0], transition: play(loop, 0.8) }),
      ring: ({ loop }) => ({
        rotate: [0, -10, 10, -10, 10, 0],
        transition: play(loop, 0.5, {}, 0.3),
      }),
    }}
  >
    <IconPart d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
    <IconPart
      d="M10.268 21a2 2 0 0 0 3.464 0"
      order={1}
      motions={{
        default: ({ loop }) => ({ x: [0, 2, -2, 1, 0], transition: play(loop, 0.8) }),
        ring: ({ loop }) => ({
          x: [0, 1.5, -1.5, 1.5, -1.5, 0],
          transition: play(loop, 0.5, {}, 0.3),
        }),
      }}
    />
  </IconPart>
));
