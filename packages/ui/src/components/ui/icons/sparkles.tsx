"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's sparkles. default: the sparkles twinkle in turn. */
export const Sparkles = createAnimatedIcon("sparkles", ["default"], () => (
  <>
    <IconPart
      d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"
      motions={{
        default: ({ loop }) => ({
          scale: [1, 0.85, 1.1, 1],
          rotate: [0, -10, 10, 0],
          transition: play(loop, 0.7),
        }),
      }}
    />
    <IconPart
      as="g"
      motions={{
        default: ({ loop }) => ({
          scale: [1, 0, 1.25, 1],
          opacity: [1, 0, 1, 1],
          transition: play(loop, 0.7, { delay: loop ? 0 : 0.1 }),
        }),
      }}
    >
      <IconPart d="M20 2v4" order={1} />
      <IconPart d="M22 4h-4" order={1} />
    </IconPart>
    <IconPart
      as="circle"
      cx={4}
      cy={20}
      r={2}
      order={2}
      motions={{
        default: ({ loop }) => ({
          scale: [1, 0, 1.25, 1],
          opacity: [1, 0, 1, 1],
          transition: play(loop, 0.7, { delay: loop ? 0 : 0.2 }),
        }),
      }}
    />
  </>
));
