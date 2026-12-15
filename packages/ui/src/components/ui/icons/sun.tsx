"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

const rays = [
  "M12 2v2",
  "m19.07 4.93-1.41 1.41",
  "M20 12h2",
  "m17.66 17.66 1.41 1.41",
  "M12 20v2",
  "m6.34 17.66-1.41 1.41",
  "M2 12h2",
  "m4.93 4.93 1.41 1.41",
];

/** Lucide's sun. default: the rays turn · spin: the rays spin · pulse: the sun glows. */
export const Sun = createAnimatedIcon("sun", ["default", "spin", "pulse"], () => (
  <>
    <IconPart
      as="circle"
      cx={12}
      cy={12}
      r={4}
      motions={{ pulse: ({ loop }) => ({ scale: [1, 0.85, 1], transition: play(loop, 0.8) }) }}
    />
    <IconPart
      as="g"
      motions={{
        default: { rotate: 45, transition: { type: "spring", stiffness: 200, damping: 14 } },
        spin: ({ loop }) => ({
          rotate: [0, 360],
          transition: play(loop, loop ? 6 : 1.2, loop ? { ease: "linear" } : {}, 0),
        }),
        pulse: ({ loop }) => ({
          scale: [1, 1.18, 1],
          opacity: [1, 0.6, 1],
          transition: play(loop, 0.8),
        }),
      }}
    >
      {rays.map((d, index) => (
        <IconPart key={d} d={d} order={1 + index * 0.5} />
      ))}
    </IconPart>
  </>
));
