"use client";

import { Button } from "@eira/ui/components/button";
import {
  type MapPin,
  type MapPosition,
  type MapShape,
  MapView,
  type Place,
} from "@eira/ui/components/map";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

/** Turns "lat lng, lat lng" into places. */
const path = (text: string): Place[] =>
  text.split(", ").map((pair) => {
    const [lat = 0, lng = 0] = pair.split(" ").map(Number);
    return { lat, lng };
  });

// Portugal, roughly, drawn by hand. Use shapesFromGeoJSON for exact borders.
const douro = "41.15 -8.68, 41.06 -8.4, 41.1 -8.0, 41.16 -7.6, 41.03 -6.93";
const tagus = "38.66 -9.24, 38.95 -8.95, 39.35 -8.5, 39.47 -8.1, 39.66 -7.53";
const back = (line: string) => line.split(", ").reverse().join(", ");
const regions: MapShape[] = [
  {
    id: "north",
    type: "area",
    label: "North",
    color: "var(--chart-1)",
    points: path(
      `41.69 -8.85, 41.87 -8.87, 42.03 -8.64, 42.14 -8.2, 41.82 -8.17, 41.92 -7.9, 41.83 -7.45, 41.97 -7.15, 41.98 -6.8, 41.94 -6.55, 41.66 -6.5, 41.57 -6.2, 41.35 -6.4, ${back(douro)}`,
    ),
  },
  {
    id: "centre",
    type: "area",
    label: "Centre",
    color: "var(--chart-2)",
    points: path(
      `${douro}, 40.75 -6.8, 40.35 -6.8, 40.0 -6.88, 39.67 -7.02, ${back(tagus)}, 38.69 -9.42, 38.78 -9.5, 39.1 -9.42, 39.36 -9.4, 39.6 -9.07, 40.15 -8.87, 40.64 -8.75`,
    ),
  },
  {
    id: "south",
    type: "area",
    label: "South",
    color: "var(--chart-3)",
    points: path(
      `${tagus}, 39.45 -7.3, 39.2 -7.2, 39.02 -6.97, 38.85 -7.04, 38.45 -7.3, 38.2 -6.95, 38.0 -7.02, 37.98 -7.25, 37.55 -7.51, 37.18 -7.41, 37.0 -7.88, 37.09 -8.25, 37.1 -8.65, 37.02 -8.99, 37.3 -8.87, 37.73 -8.79, 37.95 -8.88, 38.3 -8.78, 38.48 -8.93, 38.41 -9.21`,
    ),
  },
];

const shops: MapPin[] = [
  { id: "braga", lat: 41.55, lng: -8.42, label: "Braga", content: "Open until 7. Parking behind." },
  { id: "porto", lat: 41.15, lng: -8.61, label: "Porto", content: "Our first shop, since 2014." },
  { id: "coimbra", lat: 40.21, lng: -8.42, label: "Coimbra", content: "Closed on Mondays." },
  { id: "lisbon", lat: 38.72, lng: -9.14, label: "Lisbon", content: "Two floors and a café." },
  { id: "evora", lat: 38.57, lng: -7.91, label: "Évora", content: "Inside the old market." },
  { id: "faro", lat: 37.02, lng: -7.93, label: "Faro", content: "Open late in summer." },
];

function Shops() {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] gap-4">
      <MapView
        label="Our shops"
        className="h-[30rem]"
        shapes={regions}
        pins={shops}
        selected={selected}
        onSelectedChange={setSelected}
      />
      <div className="flex flex-wrap gap-2">
        {shops.map(({ id, label }) => (
          <Button
            key={id}
            size="sm"
            variant={id === selected ? "primary" : "outline"}
            aria-pressed={id === selected}
            onClick={() => setSelected(id === selected ? null : id)}
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}

const land = regions.map((region) => ({ ...region, color: "var(--foreground)", fill: 0.06 }));
const stops = path("38.72 -9.14, 39.24 -8.69, 39.74 -8.81, 40.21 -8.42, 40.64 -8.65, 41.15 -8.61");
const names = ["Lisbon", "Santarém", "Leiria", "Coimbra", "Aveiro", "Porto"];
const whole: MapPosition = { lat: 39.6, lng: -7.9, zoom: 6.2 };

function Route() {
  const [position, setPosition] = useState(whole);
  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] gap-4">
      <MapView
        label="Today's delivery"
        position={position}
        shapes={[
          ...land.map(({ label: _, ...region }) => ({ ...region, width: 1 })),
          { id: "route", type: "line", points: stops, width: 4, moving: true },
        ]}
        pins={stops.map((stop, index) => ({
          ...stop,
          id: `stop-${index}`,
          label: names[index] ?? "",
          content: `Stop ${index + 1} of ${stops.length}`,
          icon: <span className="text-xs font-bold">{index + 1}</span>,
        }))}
      />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => setPosition({ ...whole })}>
          Whole route
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setPosition({ lat: 38.72, lng: -9.14, zoom: 9 })}
        >
          Fly to Lisbon
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setPosition({ lat: 41.15, lng: -8.61, zoom: 9 })}
        >
          Fly to Porto
        </Button>
      </div>
    </div>
  );
}

function Drop() {
  const [place, setPlace] = useState<Place | null>(null);
  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] gap-3">
      <MapView
        label="Choose a place"
        position={whole}
        shapes={land}
        pins={place ? [{ ...place, id: "chosen", label: "Chosen place" }] : []}
        onPress={setPlace}
      />
      <p aria-live="polite" className="text-sm text-muted-foreground tabular-nums">
        {place
          ? `${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}`
          : "Press the map to drop a pin."}
      </p>
    </div>
  );
}

function Streets() {
  const [on, setOn] = useState(false);
  if (!on) {
    return (
      <div className="grid h-96 w-full place-content-center justify-items-center gap-3 rounded-xl border border-dashed p-6 text-center">
        <p className="max-w-sm text-sm text-muted-foreground">
          The pictures come from OpenStreetMap, which will see your IP address.
        </p>
        <Button onClick={() => setOn(true)}>Load the streets</Button>
      </div>
    );
  }
  return (
    <MapView
      label="Streets of Lisbon"
      position={{ lat: 38.7107, lng: -9.1366, zoom: 14 }}
      tiles={{
        url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        attribution: (
          <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
        ),
      }}
      pins={[
        {
          id: "square",
          lat: 38.7075,
          lng: -9.1364,
          label: "Praça do Comércio",
          content: "The big square by the river.",
        },
        {
          id: "castle",
          lat: 38.7139,
          lng: -9.1335,
          label: "Castelo de São Jorge",
          content: "The castle on the hill.",
        },
      ]}
    />
  );
}

export function MapShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Drawn by you"
        description="Areas and pins, with nothing fetched from anywhere. Pick a shop and the map makes room for its card."
        className="block"
      >
        <Shops />
      </Demo>
      <Demo
        title="A route"
        description="Change the position and it flies there. Pins that would overlap gather into a number."
        className="block"
      >
        <Route />
      </Demo>
      <Demo
        title="Choosing a place"
        description="onPress tells you where the map was pressed."
        className="block"
      >
        <Drop />
      </Demo>
      <Demo
        title="With streets"
        description="Give it the address of a tile provider. OpenStreetMap's own is fine for trying out; a busy site needs a provider of its own."
        className="block"
      >
        <Streets />
      </Demo>
    </div>
  );
}
