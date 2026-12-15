"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's search. default: looks around · zoom: zooms in. */
export const Search = createAnimatedIcon("search", ["default", "zoom"], () => (
  <IconPart
    as="g"
    motions={{
      default: ({ loop }) => ({
        x: [0, -2, 0, 2, 0],
        y: [0, -1.5, -3, -1.5, 0],
        transition: play(loop, 1),
      }),
      zoom: ({ loop }) => ({ scale: [1, 1.2, 1], transition: play(loop, 0.6) }),
    }}
  >
    <IconPart as="circle" cx={11} cy={11} r={8} />
    <IconPart d="m21 21-4.34-4.34" order={1} />
  </IconPart>
));
