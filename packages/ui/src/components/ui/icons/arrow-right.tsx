"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's arrow-right. default: nudges right · pointing: the head reaches out · out: leaves and comes back. */
export const ArrowRight = createAnimatedIcon("arrow-right", ["default", "pointing", "out"], () => (
  <IconPart
    as="g"
    motions={{
      default: ({ loop }) => ({ x: [0, 4, 0], transition: play(loop, 0.6, {}, 0.2) }),
      out: ({ loop }) => ({
        x: [0, 16, -16, 0],
        opacity: [1, 0, 0, 1],
        transition: play(loop, 0.8, { times: [0, 0.45, 0.55, 1] }),
      }),
    }}
  >
    <IconPart
      d="M5 12h14"
      style={{ originX: 0 }}
      motions={{
        pointing: ({ loop }) => ({ scaleX: [1, 1.22, 1], transition: play(loop, 0.6, {}, 0.2) }),
      }}
    />
    <IconPart
      d="m12 5 7 7-7 7"
      order={1}
      motions={{ pointing: ({ loop }) => ({ x: [0, 3, 0], transition: play(loop, 0.6, {}, 0.2) }) }}
    />
  </IconPart>
));
