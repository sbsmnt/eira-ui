"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's download. default: the arrow dips · drop: the arrow drops into the tray. */
export const Download = createAnimatedIcon("download", ["default", "drop"], () => (
  <>
    <IconPart d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <IconPart
      as="g"
      motions={{
        default: ({ loop }) => ({ y: [0, 3, 0], transition: play(loop, 0.6, {}, 0.2) }),
        drop: ({ loop }) => ({
          y: [0, 10, -12, 0],
          opacity: [1, 0, 0, 1],
          transition: play(loop, 0.8, { times: [0, 0.45, 0.55, 1] }),
        }),
      }}
    >
      <IconPart d="M12 15V3" order={1} />
      <IconPart d="m7 10 5 5 5-5" order={2} />
    </IconPart>
  </>
));
