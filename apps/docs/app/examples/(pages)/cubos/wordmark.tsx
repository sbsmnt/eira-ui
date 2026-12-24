"use client";

import { cn } from "@eira/ui/lib/utils";
import {
  type AnimationPlaybackControls,
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotionConfig,
  useTransform,
} from "motion/react";
import { useEffect, useId, useRef } from "react";
import { Extruded, glyphOf } from "./blocks";
import styles from "./cubos.module.css";
import type { Hits } from "./hits";
import { NIGHT, type TrackId, tracks } from "./kits";

const DEPTH = 1.6;
/** The name is taller than the titles. */
const TALL = 1.4;

const stretch = (path: string) =>
  path
    .replace(/V([\d.]+)/g, (_, y) => `V${Number((y * TALL).toFixed(2))}`)
    .replace(/M([\d.]+) ([\d.]+)/g, (_, x, y) => `M${x} ${Number((y * TALL).toFixed(2))}`);

/** Where each letter flies in from, and where scrolling sends it: across, down, and turned. */
const away: [number, number, number][] = [
  [-34, 26, -28],
  [-14, -46, 19],
  [4, 58, -14],
  [16, -38, 24],
  [38, 30, -20],
];

/** The name, whose letters are the drum pads. A hit letter jumps, and shoves the others aside. */
export function Wordmark({
  hits,
  scroll,
  onStrike,
  isAwake,
}: {
  hits: Hits;
  /** How far the first screen has scrolled away, from 0 to 1. */
  scroll: MotionValue<number>;
  onStrike: (id: TrackId) => void;
  isAwake: () => boolean;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a set of pads, not a form's fields
    <div
      role="group"
      aria-label="Drum pads"
      onKeyDown={(event) => {
        // With a pad in focus, the number keys play all five.
        const track = tracks[Number(event.key) - 1];
        if (!track || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
        event.preventDefault();
        onStrike(track.id);
      }}
      className="flex w-full -rotate-3 flex-wrap justify-end gap-y-3 portrait:max-md:gap-y-5"
    >
      {tracks.map((track, index) => (
        <Letter
          key={track.id}
          track={track}
          index={index}
          away={away[index] ?? [0, 0, 0]}
          hits={hits}
          scroll={scroll}
          onStrike={onStrike}
          isAwake={isAwake}
        />
      ))}
    </div>
  );
}

function Letter({
  track: { id, letter, name },
  index,
  away: [across, down, turn],
  hits,
  scroll,
  onStrike,
  isAwake,
}: {
  track: (typeof tracks)[number];
  index: number;
  away: [number, number, number];
} & React.ComponentProps<typeof Wordmark>) {
  const { width, path } = glyphOf(letter);
  const reduced = Boolean(useReducedMotionConfig());
  const gradient = useId();
  const pad = useRef<HTMLButtonElement>(null);
  /** Whether the press itself made the sound, so the click after it doesn't make another. */
  const played = useRef(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useMotionValue(0);

  useEffect(() => {
    const running = new Map<MotionValue<number>, AnimationPlaybackControls>();
    const shove = (value: MotionValue<number>, velocity: number, damping = 13) => {
      running.get(value)?.stop();
      running.set(value, animate(value, 0, { type: "spring", stiffness: 420, damping, velocity }));
    };
    const stopListening = hits.listen((hit) => {
      const distance = index - tracks.findIndex((track) => track.id === hit);
      if (reduced) {
        if (distance === 0) pad.current?.animate([{ opacity: 0.55 }, { opacity: 1 }], 200);
        return;
      }
      if (distance === 0) {
        shove(y, -1100);
        shove(rotate, index % 2 ? 130 : -130);
        return;
      }
      // The further away, the less it feels.
      shove(x, (Math.sign(distance) * 330) / Math.abs(distance), 18);
      shove(rotate, (Math.sign(distance) * 46) / Math.abs(distance), 18);
    });
    return () => {
      stopListening();
      for (const animation of running.values()) animation.stop();
    };
  }, [hits, index, reduced, x, y, rotate]);

  // Scrolling pulls the name apart.
  const scrollX = useTransform(scroll, [0, 1], ["0%", reduced ? "0%" : `${across * 2.4}%`]);
  const scrollY = useTransform(scroll, [0, 1], ["0%", reduced ? "0%" : `${down * 1.6}%`]);
  const scrollTurn = useTransform(scroll, [0, 1], [0, reduced ? 0 : turn]);

  return (
    <motion.div
      style={{ x: scrollX, y: scrollY, rotate: scrollTurn }}
      className="w-1/5 portrait:max-md:w-1/3"
    >
      <motion.div
        initial={{ x: `${across * 6}vw`, y: `${down * 2}vh`, rotate: turn * 3 }}
        animate={{ x: 0, y: 0, rotate: 0 }}
        transition={{ type: "spring", stiffness: 90, damping: 14, delay: index * 0.06 }}
      >
        <motion.button
          ref={pad}
          type="button"
          aria-label={`${letter}, ${name.toLowerCase()}`}
          style={{ x, y, rotate }}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            // A finger only unlocks sound as it lifts, so the first tap waits for the click.
            played.current = event.pointerType === "mouse" || isAwake();
            if (played.current) onStrike(id);
          }}
          onClick={(event) => {
            if (event.detail === 0 || !played.current) onStrike(id);
            played.current = false;
          }}
          className={cn(styles.pad, "block w-full cursor-pointer touch-manipulation outline-none")}
        >
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${width + DEPTH} ${10 * TALL + DEPTH}`}
            className="block w-full overflow-visible"
          >
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop className={styles.stop} style={{ stopColor: "var(--letter-top)" }} />
              <stop
                offset="1"
                className={styles.stop}
                style={{ stopColor: "var(--letter-bottom)" }}
              />
            </linearGradient>
            <Extruded
              path={stretch(path)}
              depth={DEPTH}
              front={`url(#${gradient})`}
              right="var(--letter-right)"
              under="var(--letter-under)"
            />
          </svg>
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

/**
 * Loose blocks behind the name: left and top in percent, then their size and depth. The ones that
 * drift behind the words at the bottom are dark, so the words stay readable.
 */
const loose = [
  { at: [3, 14], size: [7, 3], depth: 7, color: "var(--track-bass)" },
  { at: [24, 4], size: [4, 6], depth: 5, color: NIGHT },
  { at: [40, 10], size: [9, 2], depth: 9, color: "var(--track-snare)" },
  { at: [61, 3], size: [3, 3], depth: 4, color: "var(--track-clap)" },
  { at: [84, 7], size: [6, 4], depth: 8, color: NIGHT },
  { at: [-3, 58], size: [8, 5], depth: 10, color: NIGHT },
  { at: [17, 62], size: [3, 2], depth: 3, color: NIGHT },
  { at: [38, 64], size: [5, 3], depth: 12, color: "var(--track-clap)" },
  { at: [49, 82], size: [10, 3], depth: 5, color: NIGHT },
  { at: [58, 62], size: [3, 5], depth: 7, color: "var(--track-bass)" },
  { at: [80, 58], size: [4, 2], depth: 5, color: NIGHT },
  { at: [91, 74], size: [7, 6], depth: 9, color: NIGHT },
] as const;

/** They only move while the beat plays, so stopping the sound stops everything. */
export function LooseBlocks({ playing }: { playing: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      {loose.map(({ at, size, depth, color }, index) => {
        const [width, height] = size;
        return (
          <svg
            key={at.join()}
            aria-hidden="true"
            viewBox={`0 0 ${width + depth} ${height + depth}`}
            style={{
              left: `${at[0]}%`,
              top: `${at[1]}%`,
              width: `clamp(${(width + depth) * 0.45}rem, ${(width + depth) * 0.95}vw, ${(width + depth) * 0.95}rem)`,
              animationDuration: `${7 + (index % 4) * 2.5}s`,
              animationDelay: `${index * -1.7}s`,
              animationPlayState: playing ? "running" : "paused",
            }}
            className={cn(
              "absolute",
              styles.loose,
              // The words are wider on a phone, and reach the light ones at the bottom.
              at[1] > 50 && color !== NIGHT && "max-md:hidden",
            )}
          >
            <Extruded
              path={`M0 0H${width}V${height}H0Z`}
              depth={depth}
              front={color}
              right={`color-mix(in oklab, ${color} 45%, black)`}
              under={`color-mix(in oklab, ${color} 22%, black)`}
            />
          </svg>
        );
      })}
    </div>
  );
}
