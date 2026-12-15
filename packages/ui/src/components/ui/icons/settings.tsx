"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's settings. default: turns a quarter, with a spring · spin: one full turn. */
export const Settings = createAnimatedIcon("settings", ["default", "spin"], () => (
  <IconPart
    as="g"
    motions={{
      default: ({ loop }) =>
        loop
          ? { rotate: [0, 360], transition: play(loop, 2, { ease: "linear" }, 0) }
          : { rotate: 90, transition: { type: "spring", stiffness: 200, damping: 12 } },
      spin: ({ loop }) => ({ rotate: [0, 360], transition: play(loop, 1, {}, 0.2) }),
    }}
  >
    <IconPart d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" />
    <IconPart as="circle" cx={12} cy={12} r={3} order={1} />
  </IconPart>
));
