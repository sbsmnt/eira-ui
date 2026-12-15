"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's send. default: nudges forward · fly: flies off and comes back. */
export const Send = createAnimatedIcon("send", ["default", "fly"], () => (
  <IconPart
    as="g"
    motions={{
      default: ({ loop }) => ({ x: [0, 2, 0], y: [0, -2, 0], transition: play(loop, 0.6) }),
      fly: ({ loop }) => ({
        x: [0, 16, -16, 0],
        y: [0, -16, 16, 0],
        opacity: [1, 0, 0, 1],
        transition: play(loop, 0.9, { times: [0, 0.45, 0.55, 1] }),
      }),
    }}
  >
    <IconPart d="M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z" />
    <IconPart d="M20.7 3.3 9.34 14.66" order={1} />
  </IconPart>
));
