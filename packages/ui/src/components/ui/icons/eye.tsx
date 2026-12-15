"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's eye. default: blinks · look: looks left and right. */
export const Eye = createAnimatedIcon("eye", ["default", "look"], () => (
  <IconPart
    as="g"
    motions={{
      default: ({ loop }) => ({
        scaleY: [1, 0.1, 1],
        transition: play(loop, 0.35, {}, 1.4),
      }),
    }}
  >
    <IconPart d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
    <IconPart
      as="circle"
      cx={12}
      cy={12}
      r={3}
      order={1}
      motions={{ look: ({ loop }) => ({ x: [0, -3, 3, 0], transition: play(loop, 1.1) }) }}
    />
  </IconPart>
));
