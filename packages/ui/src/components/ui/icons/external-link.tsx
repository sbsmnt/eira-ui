"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's external-link. default: the arrow nudges out · out: the arrow flies off and back. */
export const ExternalLink = createAnimatedIcon("external-link", ["default", "out"], () => (
  <>
    <IconPart d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <IconPart
      as="g"
      motions={{
        default: ({ loop }) => ({ x: [0, 2, 0], y: [0, -2, 0], transition: play(loop, 0.6) }),
        out: ({ loop }) => ({
          x: [0, 10, -10, 0],
          y: [0, -10, 10, 0],
          opacity: [1, 0, 0, 1],
          transition: play(loop, 0.8, { times: [0, 0.45, 0.55, 1] }),
        }),
      }}
    >
      <IconPart d="M10 14 21 3" order={1} />
      <IconPart d="M15 3h6v6" order={2} />
    </IconPart>
  </>
));
