"use client";

import { Button } from "@eira/ui/components/button";
import { type GalleryPhoto, MasonryGallery } from "@eira/ui/components/masonry-gallery";
import { useMemo, useState } from "react";
import { Demo } from "~/app/_components/demo";

type Landscape = GalleryPhoto & { kind: "Hills" | "Water" | "Sky" };

const photos: Landscape[] = [
  {
    src: "/gallery/dunes.svg",
    alt: "Orange dunes under a pale sun",
    width: 1600,
    height: 1000,
    caption: "Dunes, late afternoon",
    color: "#fbbf77",
    kind: "Hills",
  },
  {
    src: "/gallery/pines.svg",
    alt: "Pine trees on layered green hills",
    width: 1000,
    height: 1400,
    caption: "Pine ridge",
    color: "#7fa98f",
    kind: "Hills",
  },
  {
    src: "/gallery/coast.svg",
    alt: "A bright bay with a sandy shore",
    width: 1200,
    height: 1200,
    caption: "The coast road",
    color: "#7dd3fc",
    kind: "Water",
  },
  {
    src: "/gallery/aurora.svg",
    alt: "Green and violet lights in a night sky",
    width: 1800,
    height: 900,
    caption: "Northern lights",
    color: "#12304a",
    kind: "Sky",
  },
  {
    src: "/gallery/canyon.svg",
    alt: "Red canyon walls at sunrise",
    width: 1000,
    height: 1250,
    caption: "Canyon, first light",
    color: "#f59e6c",
    kind: "Hills",
  },
  {
    src: "/gallery/harbour.svg",
    alt: "A violet sky over a dark sea",
    width: 1600,
    height: 1000,
    caption: "Harbour at dusk",
    color: "#7c5c9e",
    kind: "Water",
  },
  {
    src: "/gallery/meadow.svg",
    alt: "Rolling green hills in warm light",
    width: 1000,
    height: 1400,
    caption: "Meadow in June",
    color: "#a7c26b",
    kind: "Hills",
  },
  {
    src: "/gallery/night.svg",
    alt: "Stars and a moon over dark hills",
    width: 1600,
    height: 1000,
    caption: "Night sky",
    color: "#1e2a4a",
    kind: "Sky",
  },
  {
    src: "/gallery/orchard.svg",
    alt: "Blossom above soft green fields",
    width: 1200,
    height: 900,
    caption: "Orchard in bloom",
    color: "#f9c6dc",
    kind: "Hills",
  },
  {
    src: "/gallery/glacier.svg",
    alt: "Grey peaks under a blue sky",
    width: 1600,
    height: 1000,
    caption: "Glacier valley",
    color: "#9fb8cf",
    kind: "Water",
  },
];

const kinds = ["All", "Hills", "Water", "Sky"] as const;

function Filtered() {
  const [kind, setKind] = useState<(typeof kinds)[number]>("All");
  const shown = useMemo(
    () => photos.filter((photo) => kind === "All" || photo.kind === kind),
    [kind],
  );
  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] gap-5">
      <div className="flex flex-wrap gap-2">
        {kinds.map((name) => (
          <Button
            key={name}
            size="sm"
            variant={name === kind ? "primary" : "outline"}
            aria-pressed={name === kind}
            onClick={() => setKind(name)}
          >
            {name}
          </Button>
        ))}
      </div>
      <MasonryGallery label="Landscapes" photos={shown} columnWidth={180} />
    </div>
  );
}

function Rows() {
  return (
    <MasonryGallery
      label="Landscapes in rows"
      photos={photos}
      layout="rows"
      rowHeight={170}
      gap={8}
      hover="focus"
    />
  );
}

function Links() {
  return (
    <MasonryGallery
      label="Albums"
      photos={photos.slice(2, 6).map((photo) => ({ ...photo, href: "#albums" }))}
      layout="rows"
      rowHeight={240}
      captions="always"
    />
  );
}

export function MasonryGalleryShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="In columns"
        description="Choose a kind and the photos glide to their new places. Pick one to open it."
        className="block"
      >
        <Filtered />
      </Demo>
      <Demo
        title="In rows"
        description="Every row fills the width, and pointing at a photo dims the others."
        className="block"
      >
        <Rows />
      </Demo>
      <Demo
        title="As links"
        description="With an href a photo goes somewhere instead of opening, here with captions that stay."
        className="block"
      >
        <Links />
      </Demo>
    </div>
  );
}
