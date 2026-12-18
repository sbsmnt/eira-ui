"use client";

import { Magnetic, MagneticButton } from "@eira/ui/components/magnetic-button";
import { ArrowRight, Camera, Mail, Music } from "lucide-react";
import { Demo } from "~/app/_components/demo";

const links = [
  { label: "Photos", icon: Camera },
  { label: "Music", icon: Music },
  { label: "Email", icon: Mail },
];

export function MagneticButtonShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Magnetic button"
        description="Bring the pointer near, and it leans towards it. Move away, and it springs back."
        className="flex justify-center py-20"
      >
        <MagneticButton size="lg" className="rounded-full px-8">
          Get started <ArrowRight />
        </MagneticButton>
      </Demo>
      <Demo
        title="Strength and range"
        description="How far it follows, and from how far away."
        className="flex flex-wrap justify-center gap-12 py-16"
      >
        <MagneticButton variant="outline" strength={0.15} range={20}>
          Gentle
        </MagneticButton>
        <MagneticButton variant="outline">Normal</MagneticButton>
        <MagneticButton variant="outline" strength={0.6} range={80}>
          Strong
        </MagneticButton>
      </Demo>
      <Demo
        title="Anything else"
        description="Wrap a link or an icon in Magnetic."
        className="flex justify-center gap-3 py-16"
      >
        {links.map(({ label, icon: Icon }) => (
          <Magnetic key={label} range={24}>
            <a
              href={`#${label.toLowerCase()}`}
              aria-label={label}
              className="flex size-12 items-center justify-center rounded-full border bg-surface outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Icon className="size-5" />
            </a>
          </Magnetic>
        ))}
      </Demo>
    </div>
  );
}
