"use client";

// Shapes from Lucide (https://lucide.dev). ISC License, Copyright (c) Lucide Icons and Contributors.
import { createAnimatedIcon, IconPart, play } from "@/components/ui/animated-icon";

/** Lucide's trash-2. default: the lid lifts · shake: the bin shakes. */
export const Trash2 = createAnimatedIcon("trash-2", ["default", "shake"], () => (
  <IconPart
    as="g"
    motions={{
      shake: ({ loop }) => ({ rotate: [0, -8, 8, -6, 6, 0], transition: play(loop, 0.5) }),
    }}
  >
    <IconPart d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    <IconPart d="M10 11v6" order={2} />
    <IconPart d="M14 11v6" order={2} />
    <IconPart
      as="g"
      style={{ originX: 0, originY: 1 }}
      motions={{
        default: {
          y: -2.5,
          rotate: -12,
          transition: { type: "spring", stiffness: 380, damping: 16 },
        },
      }}
    >
      <IconPart d="M3 6h18" order={1} />
      <IconPart d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" order={1} />
    </IconPart>
  </IconPart>
));
