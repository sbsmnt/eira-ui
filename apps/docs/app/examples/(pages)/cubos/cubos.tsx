"use client";

import { Button } from "@eira/ui/components/button";
import { CopyButton } from "@eira/ui/components/copy-button";
import { HoldButton } from "@eira/ui/components/hold-button";
import { Knob } from "@eira/ui/components/knob";
import { type StepPattern, StepSequencer } from "@eira/ui/components/step-sequencer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@eira/ui/components/tabs";
import { TextEffect } from "@eira/ui/components/text-effect";
import { cn } from "@eira/ui/lib/utils";
import { useScroll } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mark, PlayMark, Skyline, StopMark, Title } from "./blocks";
import { Cover } from "./cover";
import styles from "./cubos.module.css";
import { createHits } from "./hits";
import { type Kit, kits, NIGHT, type TrackId, tracks } from "./kits";
import { Mixer } from "./mixer";
import { Machine, type Shape } from "./sound";
import { LooseBlocks, Wordmark } from "./wordmark";

const plain = () =>
  Object.fromEntries(tracks.map(({ id }) => [id, { tune: 0, length: 1 }])) as Record<
    TrackId,
    Shape
  >;

const nothing: StepPattern = Object.fromEntries(
  tracks.map(({ id }) => [id, Array.from({ length: 16 }, () => false)]),
);

/** The tokens Eira's components read, for one kit. These alone turn them into Cubos's. */
const tokensOf = ({ colors }: Kit) => ({
  "--radius": "0px",
  "--background": NIGHT,
  "--foreground": "#f4f4fa",
  "--surface": "#1d1d2b",
  "--surface-foreground": "#f4f4fa",
  "--muted": "#2b2b3d",
  "--muted-foreground": "#b9b9cb",
  "--border": "#3d3d54",
  "--primary": colors.tracks[2],
  "--primary-foreground": NIGHT,
  "--ring": "#ffffff",
});

export function Cubos() {
  const [kitId, setKitId] = useState(kits[0].id);
  const kit = kits.find(({ id }) => id === kitId) ?? kits[0];
  const { colors } = kit;

  // Each kit keeps the changes made to its beat.
  const [beats, setBeats] = useState<Record<string, StepPattern>>({});
  const pattern = beats[kit.id] ?? kit.pattern;
  const setPattern = (next: StepPattern) => setBeats((all) => ({ ...all, [kit.id]: next }));

  const [playing, setPlaying] = useState(false);
  const [tempo, setTempo] = useState(kit.tempo);
  const [filter, setFilter] = useState(100);
  const [shapes, setShapes] = useState(plain);

  const [machine] = useState(() => new Machine());
  const [hits] = useState(createHits);
  const isAwake = useCallback(() => machine.awake, [machine]);

  useEffect(() => {
    // Browsers slow the clocks of a page nobody is looking at, and the beat would stumble.
    const stop = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener("visibilitychange", stop);
    return () => {
      document.removeEventListener("visibilitychange", stop);
      machine.close();
    };
  }, [machine]);

  const play = (id: TrackId, step = 0) => {
    machine.play(id, kit.sound, shapes[id], step);
    hits.send(id, step);
  };
  const strike = (id: TrackId) => {
    machine.wake();
    play(id);
  };
  const toggle = () => {
    machine.wake();
    setPlaying(!playing);
  };
  const pick = (id: string) => {
    setKitId(id);
    setTempo(kits.find((item) => item.id === id)?.tempo ?? tempo);
  };

  const first = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: first, offset: ["start start", "end start"] });

  const field = "relative px-5 pt-14 pb-28 md:px-10 md:pt-20 md:pb-40";
  const repaint = "transition-[background-color,color] duration-(--duration-slow)";

  return (
    <div
      id="top"
      style={
        {
          ...tokensOf(kit),
          "--letter-top": colors.letters.top,
          "--letter-bottom": colors.letters.bottom,
          "--letter-right": colors.letters.right,
          "--letter-under": colors.letters.under,
          ...Object.fromEntries(tracks.map(({ id }, i) => [`--track-${id}`, colors.tracks[i]])),
        } as React.CSSProperties
      }
      className={cn(styles.page, "overflow-x-clip bg-background text-foreground")}
    >
      <header className="sticky top-0 z-30 h-0">
        <div className="flex items-start justify-between">
          <a
            href="#top"
            aria-label="Cubos, back to the top"
            className={cn(
              styles.hangLeft,
              "bg-background py-4 pr-9 pl-5 outline-none hover:text-primary focus-visible:text-primary md:pl-10",
            )}
          >
            <Mark className="h-6" />
          </a>
          <nav
            aria-label="Main"
            className={cn(
              styles.hangRight,
              "flex items-center bg-background pr-2 pl-5 font-bold md:pr-8",
            )}
          >
            {["Kits", "Beat", "Parts"].map((name) => (
              <a
                key={name}
                href={`#${name.toLowerCase()}`}
                className="px-3 py-3.5 leading-6 outline-none hover:text-primary focus-visible:text-primary focus-visible:underline max-sm:hidden"
              >
                {name}
              </a>
            ))}
            <Button
              variant="ghost"
              onClick={toggle}
              className="w-24 justify-start text-base font-bold hover:bg-transparent hover:text-primary focus-visible:text-primary focus-visible:ring-0 focus-visible:underline [&_svg]:size-3"
            >
              {playing ? <StopMark /> : <PlayMark />} {playing ? "Stop" : "Play"}
            </Button>
          </nav>
        </div>
      </header>

      <main>
        <section
          ref={first}
          aria-labelledby="cubos"
          style={
            {
              backgroundColor: colors.hero.from,
              "--face": NIGHT,
              "--ink": "#ffffff",
              "--side": colors.letters.top,
              "--focus": "#ffffff",
            } as React.CSSProperties
          }
          className={cn(
            repaint,
            "relative flex h-[calc(100svh-var(--strip))] min-h-152 flex-col justify-end overflow-hidden text-white",
          )}
        >
          {/* A gradient can't fade into another, but one colour can. */}
          <div
            aria-hidden="true"
            style={{ backgroundColor: colors.hero.to }}
            className={cn(
              repaint,
              "absolute inset-0 [mask-image:linear-gradient(160deg,transparent_10%,black)]",
            )}
          />
          <LooseBlocks playing={playing} />
          <h1 id="cubos" className="sr-only">
            Cubos
          </h1>
          <div className="relative grid flex-1 place-items-center px-6 pt-16 md:px-16">
            <div className="w-full max-w-[min(80rem,calc((100svh-18rem)*2.6))] portrait:max-md:max-w-md">
              <Wordmark hits={hits} scroll={scrollYProgress} onStrike={strike} isAwake={isAwake} />
            </div>
          </div>
          <div className="relative grid gap-6 px-5 pb-20 md:grid-cols-[1fr_auto] md:items-end md:px-10 md:pb-28">
            <p
              className={cn(
                styles.wide,
                "max-w-[22ch] text-2xl leading-[1.15] font-extrabold text-balance md:text-4xl",
              )}
            >
              A drum machine you play by its name.
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
              <Button size="lg" onClick={toggle} className={cn(styles.block, "min-w-44 text-lg")}>
                {playing ? <StopMark /> : <PlayMark />} {playing ? "Stop" : "Play the beat"}
              </Button>
              <Button
                asChild
                size="lg"
                variant="link"
                className="text-xl font-bold text-white underline decoration-2"
              >
                <a href="#beat">Write your own</a>
              </Button>
            </div>
          </div>
        </section>

        <section
          id="kits"
          aria-label="Kits"
          style={
            {
              backgroundColor: colors.kits.bg,
              color: colors.kits.ink,
              "--face": colors.kits.face,
              "--ink": colors.kits.faceInk,
              "--side": colors.kits.side,
              "--focus": colors.kits.ink,
            } as React.CSSProperties
          }
          className={cn(field, repaint)}
        >
          <div
            style={{ color: colors.kits.bg }}
            className={cn("absolute inset-x-0 top-0", repaint)}
          >
            <Skyline pattern={pattern} />
          </div>
          <Title id="kits-title">Kits</Title>
          <Tabs
            value={kit.id}
            onValueChange={pick}
            orientation="vertical"
            className="mt-10 gap-10 data-[orientation=vertical]:flex-col md:mt-14 lg:gap-14 lg:data-[orientation=vertical]:flex-row"
          >
            <TabsList
              variant="pills"
              aria-label="Kits"
              className="grid w-full shrink-0 gap-1 rounded-none bg-transparent p-0 sm:grid-cols-2 lg:w-72 lg:grid-cols-1 lg:self-start"
            >
              {kits.map(({ id, name, tempo: beats }) => (
                <TabsTrigger key={id} value={id} className={styles.kit}>
                  {name} <span className="text-sm tabular-nums">{beats}</span>
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent key={kit.id} value={kit.id} className="min-w-0 focus-visible:ring-current">
              <div className="grid items-start gap-10 md:grid-cols-2 xl:gap-14">
                <div className={cn(styles.deep, "mr-4 max-w-120")}>
                  <div
                    style={{ "--face": NIGHT, "--cut": "14px" } as React.CSSProperties}
                    className={cn(styles.panel, "p-8")}
                  >
                    <Cover pattern={pattern} hits={hits} />
                  </div>
                </div>
                <div className="grid justify-items-start gap-5">
                  <div>
                    <TextEffect
                      as="h3"
                      effect="scramble"
                      trigger="mount"
                      speed={40}
                      className={cn(
                        styles.wide,
                        "text-4xl leading-[1.05] font-extrabold xl:text-6xl",
                      )}
                    >
                      {kit.name}
                    </TextEffect>
                    <p className="mt-2 font-semibold">
                      {kit.meaning}, {kit.tempo} beats a minute
                    </p>
                  </div>
                  <p className="max-w-[44ch] text-pretty">{kit.about}</p>
                  <Button
                    size="lg"
                    onClick={toggle}
                    className={cn(styles.block, "min-w-32 text-lg")}
                  >
                    {playing ? <StopMark /> : <PlayMark />} {playing ? "Stop" : "Play"}
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </section>

        <section
          id="beat"
          aria-label="Beat"
          style={
            {
              backgroundColor: colors.beat.bg,
              color: colors.beat.ink,
              "--side": colors.beat.side,
              "--face": NIGHT,
              "--ink": "#f4f4fa",
              "--focus": colors.beat.ink,
            } as React.CSSProperties
          }
          className={cn(field, repaint)}
        >
          <div
            style={{ color: colors.beat.bg }}
            className={cn("absolute inset-x-0 top-0", repaint)}
          >
            <Skyline pattern={pattern} />
          </div>
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
            <Title id="beat-title">Beat</Title>
            <p className="max-w-[40ch] text-pretty">
              Press a step, or drag across a row to fill it. The skyline above and the kit's cover
              follow what you write.
            </p>
          </div>

          <div className={cn(styles.deep, "mt-10 mr-4 md:mt-14")}>
            <div
              style={{ "--cut": "12px" } as React.CSSProperties}
              className={cn(styles.panel, "p-6 md:p-10")}
            >
              <StepSequencer
                label="Beat"
                tracks={tracks.map(({ id, name }) => ({
                  id,
                  name,
                  color: `var(--track-${id})`,
                }))}
                value={pattern}
                onValueChange={setPattern}
                playing={playing}
                tempo={tempo}
                onStep={(step, ids) => {
                  for (const id of ids) play(id as TrackId, step);
                }}
                className="**:data-[slot=step-sequencer-step]:h-11"
              />
            </div>
          </div>

          <div className="mt-10 mr-4 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className={styles.deep}>
              <div
                style={{ "--cut": "12px" } as React.CSSProperties}
                className={cn(styles.panel, "p-6 md:p-10")}
              >
                <Mixer
                  machine={machine}
                  shapes={shapes}
                  onShapeChange={(id, shape) => setShapes((all) => ({ ...all, [id]: shape }))}
                />
              </div>
            </div>
            <div className="grid content-start gap-10">
              <div className={styles.deep}>
                <div
                  style={{ "--cut": "12px" } as React.CSSProperties}
                  className={cn(styles.panel, "flex justify-center gap-10 p-8 lg:px-10")}
                >
                  <Knob
                    label="Tempo"
                    size="lg"
                    min={60}
                    max={180}
                    resetValue={kit.tempo}
                    value={tempo}
                    onValueChange={setTempo}
                  />
                  <Knob
                    label="Filter"
                    size="lg"
                    min={0}
                    max={100}
                    resetValue={100}
                    value={filter}
                    onValueChange={(next) => {
                      setFilter(next);
                      // Pitch is heard in ratios, so the knob turns in them too.
                      machine.setCutoff(150 * 120 ** (next / 100));
                    }}
                    formatValue={(value) => `${value}%`}
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-5 lg:grid">
                <Button size="lg" onClick={toggle} className={cn(styles.block, "min-w-32 text-lg")}>
                  {playing ? <StopMark /> : <PlayMark />} {playing ? "Stop" : "Play"}
                </Button>
                <HoldButton
                  size="lg"
                  holdDuration={700}
                  doneLabel="Cleared"
                  onComplete={() => setPattern(nothing)}
                  className={cn(styles.block, "text-lg")}
                >
                  Hold to clear
                </HoldButton>
                <Button
                  size="lg"
                  variant="link"
                  onClick={() => {
                    setPattern(kit.pattern);
                    setTempo(kit.tempo);
                    setShapes(plain());
                  }}
                  className="py-3 text-lg font-bold text-current underline decoration-2"
                >
                  Back to the kit's own beat
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Parts kit={kit} pattern={pattern} repaint={repaint} />
    </div>
  );
}

const parts = [
  { slug: "step-sequencer", name: "Step sequencer", note: "The beat" },
  { slug: "knob", name: "Knob", note: "Tune, length, tempo, filter" },
  { slug: "fader", name: "Fader", note: "Levels and meters" },
  { slug: "tabs", name: "Tabs", note: "The kits" },
  { slug: "hold-button", name: "Hold button", note: "Clearing the beat" },
  { slug: "text-effect", name: "Text effect", note: "The kits' names" },
];

function Parts({ kit, pattern, repaint }: { kit: Kit; pattern: StepPattern; repaint: string }) {
  const { bg, ink, side } = kit.colors.parts;
  const css = `.${kit.id} {\n${Object.entries(tokensOf(kit))
    .map(([name, value]) => `  ${name}: ${value};`)
    .join("\n")}\n}`;

  return (
    <footer
      id="parts"
      style={
        {
          backgroundColor: bg,
          color: ink,
          "--side": side,
          "--face": NIGHT,
          "--ink": "#f4f4fa",
          "--focus": ink,
        } as React.CSSProperties
      }
      className={cn("relative px-5 pt-14 pb-16 md:px-10 md:pt-20", repaint)}
    >
      <div style={{ color: bg }} className={cn("absolute inset-x-0 top-0", repaint)}>
        <Skyline pattern={pattern} />
      </div>
      <div className="grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
        <div>
          <Title id="parts-title">Parts</Title>
          <ul className="mt-10 grid gap-1">
            {parts.map(({ slug, name, note }) => (
              <li key={slug}>
                <Link
                  href={`/components/${slug}`}
                  className="group flex w-fit flex-wrap items-baseline gap-x-4 py-1.5 outline-none focus-visible:outline-2 focus-visible:outline-current"
                >
                  <span
                    className={cn(
                      styles.wide,
                      "text-3xl leading-tight font-extrabold decoration-4 underline-offset-8 group-hover:underline md:text-5xl",
                    )}
                  >
                    {name}
                  </span>
                  <span>{note}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className={cn(styles.deep, "mr-4 self-start")}>
          <div
            style={{ "--cut": "12px" } as React.CSSProperties}
            className={cn(styles.panel, "grid gap-4 p-8")}
          >
            <h3 className={cn(styles.wide, "text-2xl leading-tight font-extrabold")}>
              Same parts, other clothes
            </h3>
            <p className="text-pretty">
              These are Eira's components as they come. Their look is changed from the outside, with
              these tokens and a small stylesheet for the stepped corners.
            </p>
            <pre className="overflow-x-auto font-mono text-sm leading-relaxed">{css}</pre>
            <CopyButton
              value={css}
              label="Copy the tokens"
              showLabel
              variant="outline"
              className="justify-self-start"
            />
          </div>
        </div>
      </div>
      <p className="mt-20">Cubos isn't a real instrument. It's an example made with Eira.</p>
    </footer>
  );
}
