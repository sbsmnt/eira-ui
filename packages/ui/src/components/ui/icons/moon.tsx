"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's moon. default: rocks to sleep. */
export const Moon = createAnimatedIcon("moon", ["default"], () => (
  <IconPart
    d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"
    motions={{
      default: ({ loop }) => ({ rotate: [0, -16, 10, -6, 0], transition: play(loop, 0.9) }),
    }}
  />
));
