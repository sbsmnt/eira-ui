"use client";

import { Button } from "@eira/ui/components/button";
import {
  MorphingDialog,
  MorphingDialogBody,
  MorphingDialogClose,
  MorphingDialogContent,
  MorphingDialogImage,
  MorphingDialogSubtitle,
  MorphingDialogTitle,
  MorphingDialogTrigger,
} from "@eira/ui/components/morphing-dialog";
import { Clock, MapPin, Sparkles } from "lucide-react";
import { Demo } from "~/app/_components/demo";

/** A small landscape drawn as an SVG, so the demo needs no image files. */
function scene(hue: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice">
  <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="oklch(0.82 0.1 ${hue})"/><stop offset="1" stop-color="oklch(0.93 0.06 ${hue + 50})"/>
  </linearGradient></defs>
  <rect width="400" height="260" fill="url(#s)"/>
  <circle cx="290" cy="92" r="34" fill="oklch(0.97 0.05 ${hue + 70})"/>
  <path d="M0 190 Q90 130 180 175 T400 160 V260 H0Z" fill="oklch(0.6 0.12 ${hue + 20})"/>
  <path d="M0 220 Q120 175 230 210 T400 205 V260 H0Z" fill="oklch(0.45 0.11 ${hue + 30})"/>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const places = [
  {
    name: "Sintra",
    region: "Lisbon district",
    hue: 140,
    time: "40 min by train",
    text: "Palaces painted yellow and red rise out of the forest on misty hills. Go early, walk up through the gardens, and leave the castle walls for the late light.",
  },
  {
    name: "Douro Valley",
    region: "Northern Portugal",
    hue: 60,
    time: "2 h from Porto",
    text: "Terraced vineyards step down to a slow river. Take the train along the water, stop at a quinta for lunch, and come back by boat as the hills turn gold.",
  },
  {
    name: "Madeira",
    region: "Atlantic islands",
    hue: 200,
    time: "1 h 45 min flight",
    text: "Paths follow old irrigation channels, the levadas, through laurel forest that's millions of years old. The walks are flat, the drops beside them are not.",
  },
];

function Places() {
  return (
    <div className="grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
      {places.map((place) => (
        <MorphingDialog key={place.name}>
          <MorphingDialogTrigger
            className="border bg-background shadow-xs"
            style={{ borderRadius: 12 }}
          >
            <MorphingDialogImage src={scene(place.hue)} alt="" className="h-36" />
            <div className="grid gap-0.5 p-3">
              <MorphingDialogTitle>{place.name}</MorphingDialogTitle>
              <MorphingDialogSubtitle>{place.region}</MorphingDialogSubtitle>
            </div>
          </MorphingDialogTrigger>
          <MorphingDialogContent style={{ borderRadius: 20 }}>
            <MorphingDialogImage src={scene(place.hue)} alt="" className="h-56 sm:h-64" />
            <div className="grid gap-0.5 p-6 pb-0">
              <MorphingDialogTitle className="text-2xl tracking-tight">
                {place.name}
              </MorphingDialogTitle>
              <MorphingDialogSubtitle>{place.region}</MorphingDialogSubtitle>
            </div>
            <MorphingDialogBody className="grid gap-5 p-6">
              <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-3.5" aria-hidden="true" />
                  {place.time}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  {place.region}
                </span>
              </div>
              <p className="leading-relaxed text-muted-foreground">{place.text}</p>
              <div className="flex justify-end">
                <Button>Plan a visit</Button>
              </div>
            </MorphingDialogBody>
            <MorphingDialogClose />
          </MorphingDialogContent>
        </MorphingDialog>
      ))}
    </div>
  );
}

function Update() {
  return (
    <MorphingDialog>
      <MorphingDialogTrigger
        className="w-full max-w-sm flex-row items-center gap-3 border bg-background py-2 pr-4 pl-2 shadow-xs"
        style={{ borderRadius: 28 }}
      >
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Sparkles className="size-4" aria-hidden="true" />
        </span>
        <span className="grid min-w-0">
          <MorphingDialogTitle className="text-sm">What's new in 2.0</MorphingDialogTitle>
          <MorphingDialogSubtitle className="truncate text-xs">
            Themes, a sidebar and 12 new components
          </MorphingDialogSubtitle>
        </span>
      </MorphingDialogTrigger>
      <MorphingDialogContent size="sm" style={{ borderRadius: 28 }}>
        <div className="grid gap-1 p-6 pr-14">
          <MorphingDialogTitle className="text-lg">What's new in 2.0</MorphingDialogTitle>
          <MorphingDialogSubtitle>Themes, a sidebar and 12 new components</MorphingDialogSubtitle>
        </div>
        <MorphingDialogBody className="grid gap-4 px-6 pb-6">
          <ul className="grid gap-2 text-muted-foreground">
            <li>A theme playground with contrast checks.</li>
            <li>A collapsible sidebar with tooltips on the icon rail.</li>
            <li>Chat threads that stream Markdown, with sources.</li>
          </ul>
          <Button variant="outline" className="justify-self-start">
            Read the changelog
          </Button>
        </MorphingDialogBody>
        <MorphingDialogClose className="bg-transparent text-muted-foreground backdrop-blur-none hover:bg-accent hover:text-foreground" />
      </MorphingDialogContent>
    </MorphingDialog>
  );
}

export function MorphingDialogShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Cards that open"
        description="Click a card: its picture, title and subtitle travel into the dialog while the frame stretches around them, and the details fade up once it lands. Escape, a click outside or × plays it back."
      >
        <Places />
      </Demo>
      <Demo
        title="Any shape"
        description="The trigger can be any shape. Here a pill opens into a rounded panel. Corner radii set in style morph along the way."
      >
        <Update />
      </Demo>
    </div>
  );
}
