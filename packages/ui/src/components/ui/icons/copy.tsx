"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's copy. default: the sheets slide over each other. */
export const Copy = createAnimatedIcon("copy", ["default"], () => (
  <>
    <IconPart
      d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"
      motions={{
        default: ({ loop }) => ({ x: [0, 2, 0], y: [0, 2, 0], transition: play(loop, 0.5) }),
      }}
    />
    <IconPart
      d="M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z"
      order={1}
      motions={{
        default: ({ loop }) => ({ x: [0, -2, 0], y: [0, -2, 0], transition: play(loop, 0.5) }),
      }}
    />
  </>
));
