"use client";

import { Lightbox, type LightboxImage } from "@eira/ui/components/lightbox";
import { Demo } from "~/app/_components/demo";

const photos: LightboxImage[] = [
  {
    src: "/gallery/dunes.svg",
    alt: "Orange dunes under a pale sun",
    caption: "Dunes, late afternoon",
  },
  { src: "/gallery/harbour.svg", alt: "A violet sky over a dark sea", caption: "Harbour at dusk" },
  { src: "/gallery/pines.svg", alt: "Pine trees on layered green hills", caption: "Pine ridge" },
  { src: "/gallery/glacier.svg", alt: "Grey peaks under a blue sky", caption: "Glacier valley" },
  {
    src: "/gallery/meadow.svg",
    alt: "Rolling green hills in warm light",
    caption: "Meadow in June",
  },
  { src: "/gallery/night.svg", alt: "Stars and a moon over dark hills", caption: "Night sky" },
];

export function LightboxShowcase() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Demo
        wide
        title="A gallery"
        description="Pick a photo: it grows out of its thumbnail. Swipe, drag or use the arrows and arrow keys to move along; drag down, press Escape or close to shrink it back into the grid."
      >
        <Lightbox
          label="Landscapes"
          images={photos}
          className="w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
        />
      </Demo>
      <Demo
        title="Other shapes"
        description="thumbnailClassName sets the thumbnails' shape; the viewer always shows the whole photo."
      >
        <Lightbox
          label="Portraits"
          images={photos.filter((_, at) => at === 2 || at === 4)}
          className="w-full grid-cols-2"
          thumbnailClassName="aspect-[3/4]"
        />
      </Demo>
      <Demo title="Wide" description="Two wide frames, for before-and-after or a pair of shots.">
        <Lightbox
          label="Wide shots"
          images={[photos[3], photos[5]].filter((photo) => photo !== undefined)}
          className="w-full grid-cols-1"
          thumbnailClassName="aspect-video"
        />
      </Demo>
    </div>
  );
}
