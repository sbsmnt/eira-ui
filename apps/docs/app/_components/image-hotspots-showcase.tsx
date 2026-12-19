"use client";

import { Button } from "@eira/ui/components/button";
import { type Hotspot, ImageHotspots } from "@eira/ui/components/image-hotspots";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const room = {
  src: "/hotspots/room.svg",
  alt: "A living room with a green sofa, a floor lamp, a plant and a round table",
  width: 1600,
  height: 1000,
};

const furniture: Hotspot[] = [
  { id: "sofa", x: 46, y: 62, title: "Moss sofa", content: "Wool, seats three. €890" },
  { id: "lamp", x: 78.5, y: 30, title: "Arc lamp", content: "Brass, dims by touch. €140" },
  { id: "plant", x: 14, y: 52, title: "Rubber plant", content: "Likes light, not sun. €35" },
  { id: "table", x: 52, y: 82, title: "Round table", content: "Solid oak, 80 cm. €220" },
];

const tour: Hotspot[] = [
  { id: "light", x: 24, y: 28, title: "Start with light", content: "Leave the window clear." },
  { id: "art", x: 50, y: 25, title: "Hang art lower", content: "Its middle at eye level." },
  { id: "seat", x: 46, y: 62, title: "One strong colour", content: "The sofa sets the tone." },
  { id: "rug", x: 70, y: 88, title: "A rug to gather it", content: "Big enough for every leg." },
];

function Editor() {
  const [spots, setSpots] = useState<Hotspot[]>([
    { id: "spot-1", x: 46, y: 62, title: "Spot 1" },
    { id: "spot-2", x: 78.5, y: 30, title: "Spot 2" },
  ]);
  const [next, setNext] = useState(3);
  return (
    <ImageHotspots
      {...room}
      variant="number"
      spots={spots.map((spot) => ({
        ...spot,
        content: (
          <div className="grid justify-items-start gap-3">
            <p className="tabular-nums">
              {spot.x}% across, {spot.y}% down
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSpots((all) => all.filter(({ id }) => id !== spot.id))}
            >
              Remove
            </Button>
          </div>
        ),
      }))}
      onAdd={(place) => {
        setSpots((all) => [...all, { ...place, id: `spot-${next}`, title: `Spot ${next}` }]);
        setNext(next + 1);
      }}
      onMove={(id, place) =>
        setSpots((all) => all.map((spot) => (spot.id === id ? { ...spot, ...place } : spot)))
      }
    />
  );
}

export function ImageHotspotsShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo title="Shop the room" description="Press a spot to read about it." className="block">
        <ImageHotspots {...room} spots={furniture} />
      </Demo>
      <Demo
        title="A guided tour"
        description="With zoom the picture moves in on each spot, steps go through them in order, and the legend lists them."
        className="block"
      >
        <ImageHotspots {...room} spots={tour} variant="number" zoom={1.7} steps legend />
      </Demo>
      <Demo
        title="Placing spots"
        description="Press the picture to add one. Drag it, or use the arrow keys, to move it."
        className="block"
      >
        <Editor />
      </Demo>
    </div>
  );
}
