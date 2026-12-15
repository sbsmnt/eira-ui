"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's refresh-cw. default: one turn · spin: steady spinning, for loading (use with loop). */
export const RefreshCw = createAnimatedIcon("refresh-cw", ["default", "spin"], () => (
  <IconPart
    as="g"
    motions={{
      default: ({ loop }) => ({ rotate: [0, 360], transition: play(loop, 0.8, {}, 0.3) }),
      spin: ({ loop }) => ({ rotate: [0, 360], transition: play(loop, 1, { ease: "linear" }, 0) }),
    }}
  >
    <IconPart d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
    <IconPart d="M21 3v5h-5" order={1} />
    <IconPart d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
    <IconPart d="M8 16H3v5" order={1} />
  </IconPart>
));
