"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's plus. default: turns a quarter · pop: pops. */
export const Plus = createAnimatedIcon("plus", ["default", "pop"], () => (
  <IconPart
    as="g"
    motions={{
      default: { rotate: 90, transition: { type: "spring", stiffness: 260, damping: 14 } },
      pop: ({ loop }) => ({ scale: [1, 1.3, 1], transition: play(loop, 0.4) }),
    }}
  >
    <IconPart d="M5 12h14" />
    <IconPart d="M12 5v14" order={1} />
  </IconPart>
));
