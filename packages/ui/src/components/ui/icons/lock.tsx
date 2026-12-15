"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's lock. default: the shackle lifts open · shake: a locked shake. */
export const Lock = createAnimatedIcon("lock", ["default", "shake"], () => (
  <IconPart
    as="g"
    motions={{
      shake: ({ loop }) => ({ x: [0, -2, 2, -1.5, 1.5, 0], transition: play(loop, 0.45) }),
    }}
  >
    <IconPart d="M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z" />
    <IconPart
      d="M7 11V7a5 5 0 0 1 10 0v4"
      order={1}
      motions={{
        default: { y: -2.5, transition: { type: "spring", stiffness: 380, damping: 14 } },
      }}
    />
  </IconPart>
));
