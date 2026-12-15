"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's check. default: a springy tick. */
export const Check = createAnimatedIcon("check", ["default"], () => (
  <IconPart
    d="M20 6 9 17l-5-5"
    motions={{
      default: ({ loop }) => ({
        scale: [1, 0.8, 1.2, 1],
        rotate: [0, -8, 4, 0],
        transition: play(loop, 0.5),
      }),
    }}
  />
));
