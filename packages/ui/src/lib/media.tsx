"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { spring } from "@/lib/motion";

/**
 * What an audio or video player needs, without any looks: the state of a media element, ways
 * to control it, a seek bar's behaviour, and a play button icon that turns into pause.
 * AudioPlayer and VideoPlayer are built on it, and so can yours be.
 *
 *   const media = useMedia<HTMLAudioElement>();
 *   <audio ref={media.ref} src="/song.mp3" />
 *   <button onClick={media.toggle}><PlayPauseIcon playing={media.playing} /></button>
 */

type MediaState = {
  playing: boolean;
  /** It should be playing, but it's still loading. */
  waiting: boolean;
  ended: boolean;
  /** The file couldn't be loaded or played. */
  failed: boolean;
  /** In seconds, as is `duration`. Updated a few times a second; see useMediaFrame. */
  time: number;
  /** 0 until it's known. Infinity for a live stream. */
  duration: number;
  /** How far it has loaded from where it's playing, in seconds. */
  buffered: number;
  volume: number;
  muted: boolean;
  rate: number;
};

const initialState: MediaState = {
  playing: false,
  waiting: false,
  ended: false,
  failed: false,
  time: 0,
  duration: 0,
  buffered: 0,
  volume: 1,
  muted: false,
  rate: 1,
};

const EVENTS = [
  "play",
  "playing",
  "pause",
  "ended",
  "waiting",
  "canplay",
  "seeking",
  "seeked",
  "timeupdate",
  "progress",
  "durationchange",
  "loadedmetadata",
  "emptied",
  "volumechange",
  "ratechange",
  "error",
] as const;

function bufferedEnd({ buffered, currentTime }: HTMLMediaElement) {
  for (let i = 0; i < buffered.length; i++) {
    if (buffered.start(i) <= currentTime + 0.5 && buffered.end(i) >= currentTime) {
      return buffered.end(i);
    }
  }
  return 0;
}

/** The one that's playing, so that starting another can stop it. */
let current: HTMLMediaElement | null = null;

type UseMediaOptions = {
  /** Pause whichever other player is going when this one starts. Default true. */
  exclusive?: boolean;
};

/** Follows a media element and controls it. Put `ref` on the `<audio>` or `<video>`. */
function useMedia<E extends HTMLMediaElement = HTMLMediaElement>({
  exclusive = true,
}: UseMediaOptions = {}) {
  const [element, ref] = React.useState<E | null>(null);
  const [state, setState] = React.useState(initialState);

  React.useEffect(() => {
    if (!element) return;
    const sync = (event?: Event) => {
      if (event?.type === "play" && exclusive) {
        if (current && current !== element) current.pause();
        current = element;
      }
      const playing = !element.paused && !element.ended;
      setState((was) => ({
        playing,
        waiting:
          playing &&
          (event?.type === "waiting" ||
            (was.waiting && event?.type !== "playing" && event?.type !== "canplay")),
        ended: element.ended,
        failed: Boolean(element.error),
        time: element.currentTime,
        duration: Number.isNaN(element.duration) ? 0 : element.duration,
        buffered: bufferedEnd(element),
        volume: element.volume,
        muted: element.muted,
        rate: element.playbackRate,
      }));
    };
    for (const name of EVENTS) element.addEventListener(name, sync);
    // It may have loaded, or failed, before React got here.
    sync();
    return () => {
      for (const name of EVENTS) element.removeEventListener(name, sync);
      if (current === element) current = null;
    };
  }, [element, exclusive]);

  const controls = React.useMemo(() => {
    const seek = (time: number) => {
      if (!element) return;
      const end = Number.isFinite(element.duration) ? element.duration : time;
      element.currentTime = Math.min(Math.max(0, time), Math.max(0, end));
    };
    // Browsers can refuse to play, such as before the first click. The state shows it.
    const play = () => void element?.play()?.catch(() => {});
    const pause = () => element?.pause();
    return {
      play,
      pause,
      seek,
      toggle: () => (element?.paused || element?.ended ? play() : pause()),
      skip: (seconds: number) => element && seek(element.currentTime + seconds),
      setVolume: (volume: number) => {
        if (!element) return;
        element.volume = Math.min(1, Math.max(0, volume));
        element.muted = element.volume === 0;
      },
      toggleMuted: () => {
        if (!element) return;
        const silent = element.muted || element.volume === 0;
        if (silent && element.volume === 0) element.volume = 0.5;
        element.muted = !silent;
      },
      setRate: (rate: number) => {
        if (!element) return;
        element.playbackRate = rate;
        // Otherwise loading the next file puts it back to 1.
        element.defaultPlaybackRate = rate;
      },
      reload: () => element?.load(),
    };
  }, [element]);

  return { ref, element, ...state, ...controls };
}

/** Calls `paint` on every frame while it plays, and whenever the time changes otherwise. */
function useMediaFrame(
  element: HTMLMediaElement | null,
  paint: (time: number, duration: number) => void,
) {
  const latest = React.useRef(paint);
  React.useLayoutEffect(() => {
    latest.current = paint;
    if (element) paint(element.currentTime, element.duration || 0);
  });
  React.useEffect(() => {
    if (!element) return;
    let frame = 0;
    const once = () => latest.current(element.currentTime, element.duration || 0);
    const loop = () => {
      once();
      frame = element.paused ? 0 : requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      loop();
    };
    const names = ["timeupdate", "seeking", "seeked", "durationchange", "emptied"];
    element.addEventListener("play", start);
    for (const name of names) element.addEventListener(name, once);
    start();
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("play", start);
      for (const name of names) element.removeEventListener(name, once);
    };
  }, [element]);
}

type UseSeekBarOptions = {
  time: number;
  duration: number;
  onSeek: (time: number) => void;
  /** Seconds per press of an arrow key. Default 5. */
  step?: number;
  label?: string;
};

/**
 * A slider for the time: drag, click, arrow keys, Page Up and Down, Home and End. Spread
 * `props` on the bar. `hover` is where the pointer is along it, from 0 to 1, or null.
 */
function useSeekBar({ time, duration, onSeek, step = 5, label = "Seek" }: UseSeekBarOptions) {
  const [hover, setHover] = React.useState<number | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const known = Number.isFinite(duration) && duration > 0;

  const along = (event: React.PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return box.width ? Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) : 0;
  };
  const stop = () => setDragging(false);

  const props = {
    role: "slider",
    tabIndex: known ? 0 : -1,
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": known ? Math.round(duration) : 0,
    "aria-valuenow": known ? Math.round(Math.min(time, duration)) : 0,
    "aria-valuetext": known ? `${formatTime(time)} of ${formatTime(duration)}` : "Not loaded",
    "aria-disabled": !known || undefined,
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0 || !known) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
      onSeek(along(event) * duration);
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      if (!known) return;
      const at = along(event);
      setHover(at);
      if (dragging) onSeek(at * duration);
    },
    onPointerLeave: () => setHover(null),
    onPointerUp: (event: React.PointerEvent<HTMLElement>) => {
      stop();
      if (event.pointerType === "touch") setHover(null);
    },
    onPointerCancel: stop,
    onLostPointerCapture: stop,
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      if (!known || event.metaKey || event.ctrlKey || event.altKey) return;
      const big = Math.max(step * 2, duration / 10);
      const next = {
        ArrowRight: time + step,
        ArrowUp: time + step,
        ArrowLeft: time - step,
        ArrowDown: time - step,
        PageUp: time + big,
        PageDown: time - big,
        Home: 0,
        End: duration,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      onSeek(Math.min(duration, Math.max(0, next)));
    },
  } as const;

  return { props, hover, dragging };
}

/** 65 → "1:05", 3723 → "1:02:03". */
function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "–:––";
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor(whole / 60) % 60;
  const two = (value: number) => String(value).padStart(2, "0");
  return hours > 0
    ? `${hours}:${two(minutes)}:${two(whole % 60)}`
    : `${minutes}:${two(whole % 60)}`;
}

// Both are two shapes with four corners each, so one can become the other.
const PLAY = ["M8 5L13.5 8.5L13.5 15.5L8 19Z", "M13.5 8.5L19 12L19 12L13.5 15.5Z"];
const PAUSE = ["M7.5 5.5L9.5 5.5L9.5 18.5L7.5 18.5Z", "M14.5 5.5L16.5 5.5L16.5 18.5L14.5 18.5Z"];

function PlayPauseIcon({ playing, className }: { playing: boolean; className?: string }) {
  const reduced = useReducedMotionConfig();
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
      className={className}
    >
      {[0, 1].map((half) => (
        <motion.path
          key={half}
          initial={false}
          animate={{ d: (playing ? PAUSE : PLAY)[half] }}
          transition={reduced ? { duration: 0 } : spring.snappy}
        />
      ))}
    </svg>
  );
}

/** A speaker whose waves come and go with the volume, crossed out when it's silent. */
function VolumeIcon({
  volume,
  muted,
  className,
}: {
  volume: number;
  muted: boolean;
  className?: string;
}) {
  const level = muted ? 0 : volume;
  const wave = "transition-[opacity,translate] duration-(--duration-base) ease-(--ease-smooth)";
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M11 5 6.5 8.8H3.5v6.4h3L11 19z" fill="currentColor" />
      <path
        d="M15 9.2a4 4 0 0 1 0 5.6"
        className={wave}
        style={{ opacity: level > 0 ? 1 : 0, translate: level > 0 ? "0" : "-2px" }}
      />
      <path
        d="M18 6.5a8 8 0 0 1 0 11"
        className={wave}
        style={{ opacity: level > 0.5 ? 1 : 0, translate: level > 0.5 ? "0" : "-2px" }}
      />
      <path d="m15.5 9.5 5 5m0-5-5 5" className={wave} style={{ opacity: level > 0 ? 0 : 1 }} />
    </svg>
  );
}

export {
  formatTime,
  type MediaState,
  PlayPauseIcon,
  useMedia,
  useMediaFrame,
  useSeekBar,
  VolumeIcon,
};
