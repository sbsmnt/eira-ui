"use client";

import { AspectRatio } from "@eira/ui/components/aspect-ratio";
import {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@eira/ui/components/carousel";
import { Demo } from "~/app/_components/demo";

const places = [
  ["Lisbon", "Yellow trams and terracotta roofs", 60],
  ["Porto", "Port cellars along the Douro", 25],
  ["Sintra", "Palaces in the misty hills", 140],
  ["Algarve", "Golden cliffs and quiet coves", 80],
  ["Madeira", "Levadas through laurel forest", 160],
  ["Azores", "Crater lakes in the Atlantic", 200],
] as const;

function Slide({ name, caption, hue }: { name: string; caption: string; hue: number }) {
  return (
    <AspectRatio
      ratio={16 / 10}
      className="rounded-xl"
      style={{
        background: `linear-gradient(160deg, oklch(0.78 0.13 ${hue}), oklch(0.42 0.12 ${hue + 40}))`,
      }}
    >
      <div className="absolute inset-x-0 bottom-0 grid gap-0.5 p-4 text-white">
        <p className="text-lg font-semibold">{name}</p>
        <p className="text-sm text-white/80">{caption}</p>
      </div>
    </AspectRatio>
  );
}

export function CarouselShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="One at a time"
        description="Swipe, scroll sideways, drag with the mouse, or use the arrows and the arrow keys. The dot marker slides to the current slide. This one loops and advances every 4 seconds, pausing while you hover or focus it."
        className="block"
      >
        <Carousel label="Places in Portugal" loop autoplay={4000} className="mx-auto max-w-2xl">
          <CarouselContent>
            {places.map(([name, caption, hue]) => (
              <CarouselItem key={name}>
                <Slide name={name} caption={caption} hue={hue} />
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
          <CarouselDots />
        </Carousel>
      </Demo>
      <Demo
        title="Several at once"
        description="Items with basis-1/2 show two at a time. Without loop, the arrows fade away at either end."
        className="block"
      >
        <Carousel label="More places">
          <CarouselContent>
            {places.map(([name, caption, hue]) => (
              <CarouselItem key={name} className="basis-[calc(50%-0.5rem)]">
                <Slide name={name} caption={caption} hue={hue} />
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
          <CarouselDots />
        </Carousel>
      </Demo>
    </div>
  );
}
