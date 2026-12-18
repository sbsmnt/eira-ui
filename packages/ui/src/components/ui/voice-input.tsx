"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Spinner } from "@/components/ui/spinner";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A microphone button that opens into a live waveform, and hands you the recording or its
 * words.
 *
 *   <VoiceInput onRecord={(audio) => upload(audio)} />
 *
 *   <VoiceInput
 *     transcribe={async (audio, { signal }) => {
 *       const response = await fetch("/api/transcribe", { method: "POST", body: audio, signal });
 *       return response.text();
 *     }}
 *     onTranscript={(words) => setText((text) => `${text} ${words}`.trim())}
 *   />
 *
 * The browser asks for the microphone the first time. While it records, the waveform follows
 * your voice, and it tells you if it can't hear anything. The tick finishes, and the cross or
 * Escape throws the recording away. If `transcribe` fails, the recording is kept so you can try
 * again.
 *
 * It only turns sound into a file; turning speech into words is up to the service you call.
 * Recording needs a secure page: https, or localhost.
 *
 * The waveform comes in five styles, set with `waveform`: "bars", "ribbon", "dots", "wave" and
 * "pulse". `VoiceWaveform` is the waveform on its own, for any sound you can measure.
 */

type VoiceStatus = "idle" | "starting" | "recording" | "transcribing" | "error";

type VoiceLabels = {
  start: string;
  cancel: string;
  finish: string;
  recording: string;
  transcribing: string;
  retry: string;
  dismiss: string;
  quiet: string;
  blocked: string;
  missing: string;
  unsupported: string;
  failed: string;
  transcribeFailed: string;
};

const defaultLabels: VoiceLabels = {
  start: "Record your voice",
  cancel: "Cancel recording",
  finish: "Finish recording",
  recording: "Recording",
  transcribing: "Writing it down…",
  retry: "Try again",
  dismiss: "Dismiss",
  quiet: "Can't hear anything",
  blocked: "The microphone is blocked in your browser's settings.",
  missing: "No microphone found.",
  unsupported: "This browser can't record sound.",
  failed: "Couldn't start recording.",
  transcribeFailed: "Couldn't write that down.",
};

type VoiceInputProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Gets the recording when it's finished, with its length in seconds. */
  onRecord?: (audio: Blob, details: { duration: number }) => void;
  /** Turns the recording into words. `signal` aborts if it's cancelled. */
  transcribe?: (audio: Blob, details: { duration: number; signal: AbortSignal }) => Promise<string>;
  /** Gets the words from `transcribe`. */
  onTranscript?: (text: string) => void;
  onStatusChange?: (status: VoiceStatus) => void;
  /** Finishes by itself after so many seconds. Default 300. */
  maxDuration?: number;
  disabled?: boolean;
  /** How the sound is drawn while it records. Default "bars". */
  waveform?: VoiceWaveformVariant;
  labels?: Partial<VoiceLabels>;
};

/* -------------------------------------------------------------------------------------------- */
/* Waveform                                                                                     */
/* -------------------------------------------------------------------------------------------- */

const BAR = 3;
const GAP = 2;
/** Milliseconds of sound in each bar. */
const STEP = 60;

type VoiceWaveformVariant = "bars" | "ribbon" | "dots" | "wave" | "pulse";

type VoiceWaveformProps = React.ComponentProps<"canvas"> & {
  /** How loud it is at this moment, from 0 to 1. Called for each bar. */
  getLevel: () => number;
  /**
   * "bars", "ribbon" and "dots" move in from the right and show the last few seconds. "wave"
   * and "pulse" stay in place and show only this moment. Default "bars".
   */
  variant?: VoiceWaveformVariant;
};

/** What a variant has to draw with. The canvas is already clear, in CSS pixels. */
type Scene = {
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** The level so many steps ago, 0 being the newest. */
  levelAt: (stepsAgo: number) => number;
  /** How far through the current step it is, from 0 to 1. */
  progress: number;
  /** The newest level, eased so that it swells rather than jumps. */
  smooth: number;
  /** Seconds, for movement of its own. Stands still with reduced motion. */
  time: number;
};

/** Where the bar from so many steps ago starts. The newest slides in past the right edge. */
const barX = (width: number, stepsAgo: number, progress: number, pitch: number) =>
  width - (stepsAgo + progress) * pitch;

/** Older sound fades away towards the left edge. */
const fadeAt = (x: number) => Math.min(1, Math.max(0, x / 32));

const painters: Record<VoiceWaveformVariant, (scene: Scene) => void> = {
  bars({ context, width, height, levelAt, progress }) {
    const pitch = BAR + GAP;
    for (let i = 0; i <= width / pitch + 1; i++) {
      const x = barX(width, i, progress, pitch);
      const level = levelAt(i);
      const tall = Math.max(BAR, level * height);
      context.globalAlpha = fadeAt(x) * (level > 0.04 ? 1 : 0.4);
      context.beginPath();
      context.roundRect(x, (height - tall) / 2, BAR, tall, BAR / 2);
      context.fill();
    }
  },

  ribbon({ context, width, height, levelAt, progress }) {
    const pitch = (BAR + GAP) * 1.6;
    const points: [x: number, half: number][] = [];
    for (let i = 0; i <= width / pitch + 2; i++) {
      // Averaged with its neighbours, which takes the edge off.
      const level = (levelAt(i) * 2 + levelAt(i + 1) + levelAt(Math.max(0, i - 1))) / 4;
      points.push([barX(width, i, progress, pitch) + pitch, Math.max(0.75, (level * height) / 2)]);
    }
    const middle = height / 2;
    // Curves through the halfway points, along the top and then back along the bottom.
    const edge = (list: typeof points, side: 1 | -1) => {
      for (let i = 0; i < list.length - 1; i++) {
        const [x, half] = list[i] as [number, number];
        const [nextX, nextHalf] = list[i + 1] as [number, number];
        context.quadraticCurveTo(
          x,
          middle + half * side,
          (x + nextX) / 2,
          middle + ((half + nextHalf) / 2) * side,
        );
      }
    };
    const [startX, startHalf] = points[0] as [number, number];
    context.beginPath();
    context.moveTo(startX, middle - startHalf);
    edge(points, -1);
    const back = points.toReversed();
    const [endX, endHalf] = back[0] as [number, number];
    context.lineTo(endX, middle + endHalf);
    edge(back, 1);
    context.closePath();
    context.fill();
    // One shape can't fade bar by bar, so rub out its left end instead.
    const fade = context.createLinearGradient(0, 0, 32, 0);
    fade.addColorStop(0, "rgb(0 0 0 / 1)");
    fade.addColorStop(1, "rgb(0 0 0 / 0)");
    context.globalCompositeOperation = "destination-out";
    context.fillStyle = fade;
    context.fillRect(0, 0, 32, height);
    context.globalCompositeOperation = "source-over";
  },

  dots({ context, width, height, levelAt }) {
    const pitch = 5;
    // An odd number of rows, so that silence is one line through the middle.
    const rows = Math.max(1, Math.floor((height / pitch - 1) / 2) * 2 + 1);
    const top = (height - (rows - 1) * pitch) / 2;
    const middle = (rows - 1) / 2;
    const columns = Math.floor(width / pitch);
    for (let i = 0; i < columns; i++) {
      // Columns light up where they are, like a display, rather than gliding.
      const x = width - i * pitch - pitch / 2;
      const reach = Math.round(levelAt(i) * middle);
      for (let row = 0; row < rows; row++) {
        const lit = Math.abs(row - middle) <= reach && levelAt(i) > 0.04;
        context.globalAlpha = fadeAt(x) * (lit ? 1 : 0.15);
        context.beginPath();
        context.arc(x, top + row * pitch, 1.5, 0, Math.PI * 2);
        context.fill();
      }
    }
  },

  wave({ context, width, height, smooth, time }) {
    const strands = [
      { size: 1, turns: 2.2, speed: 5, alpha: 1 },
      { size: 0.65, turns: 3.1, speed: -3.6, alpha: 0.5 },
      { size: 0.4, turns: 1.6, speed: 4.2, alpha: 0.3 },
    ];
    context.lineWidth = 1.5;
    context.lineCap = "round";
    for (const { size, turns, speed, alpha } of strands) {
      context.globalAlpha = alpha;
      context.beginPath();
      for (let x = 0; x <= width; x += 2) {
        const along = x / width;
        // Tied down at both ends.
        const envelope = Math.sin(along * Math.PI) ** 2;
        const swing = Math.sin(along * turns * Math.PI * 2 - time * speed);
        const y = height / 2 + swing * envelope * size * smooth * (height / 2 - 1);
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    }
  },

  pulse({ context, width, height, levelAt, smooth, progress }) {
    const pitch = BAR + GAP;
    const reach = Math.floor((width / 2 - BAR / 2) / pitch);
    for (let i = -reach; i <= reach; i++) {
      const away = Math.abs(i);
      const share = reach > 0 ? away / reach : 0;
      // Sound ripples outwards: the further from the middle, the older it is.
      const older = levelAt(away / 2 + 1) * (1 - progress) + levelAt(away / 2) * progress;
      const level = (away === 0 ? smooth : older) * (1 - share ** 1.5);
      const tall = Math.max(BAR, level * height);
      context.globalAlpha = (1 - share * 0.8) * (level > 0.04 ? 1 : 0.4);
      context.beginPath();
      context.roundRect(width / 2 + i * pitch - BAR / 2, (height - tall) / 2, BAR, tall, BAR / 2);
      context.fill();
    }
  },
};

/** Sound as a moving picture, in the colour of the text around it. */
function VoiceWaveform({ getLevel, variant = "bars", className, ...props }: VoiceWaveformProps) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotionConfig();
  const latest = React.useRef(getLevel);
  latest.current = getLevel;
  // Newest last. Kept here, so that changing the variant doesn't lose them.
  const levels = React.useRef<number[]>([]);

  React.useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    // Both by the frames' own clock, so they start with the first frame.
    let sampledAt: number | undefined;
    let drawnAt = 0;
    let smooth = 0;
    let frame = 0;

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      // After a pause, such as a hidden tab, it carries on rather than catching up.
      if (sampledAt === undefined || now - sampledAt > 1000) sampledAt = now - STEP;
      let fresh = false;
      while (now - sampledAt >= STEP) {
        sampledAt += STEP;
        levels.current.push(Math.min(1, Math.max(0, latest.current())));
        fresh = true;
      }
      // Without motion, it steps along instead of gliding.
      if (reduced && !fresh) return;
      const newest = levels.current.at(-1) ?? 0;
      smooth += (newest - smooth) * (1 - Math.exp(-(now - drawnAt) / 70));
      drawnAt = now;

      const { clientWidth: width, clientHeight: height } = canvas;
      const ratio = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(width * ratio)) canvas.width = Math.round(width * ratio);
      if (canvas.height !== Math.round(height * ratio)) canvas.height = Math.round(height * ratio);
      // More than any variant has room for.
      const keep = Math.ceil(width / 4) + 8;
      if (levels.current.length > keep) levels.current.splice(0, levels.current.length - keep);

      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.globalAlpha = 1;
      context.clearRect(0, 0, width, height);
      context.fillStyle = context.strokeStyle = getComputedStyle(canvas).color;
      painters[variant]({
        context,
        width,
        height,
        levelAt: (stepsAgo) =>
          levels.current[levels.current.length - 1 - Math.floor(stepsAgo)] ?? 0,
        progress: reduced ? 0 : (now - sampledAt) / STEP,
        smooth,
        time: reduced ? 0 : now / 1000,
      });
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [reduced, variant]);

  return (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas can't be focused
    <canvas
      ref={ref}
      aria-hidden="true"
      data-slot="voice-waveform"
      data-variant={variant}
      className={cn("h-5 w-full min-w-0", className)}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Recording                                                                                    */
/* -------------------------------------------------------------------------------------------- */

type Session = {
  stream: MediaStream;
  recorder: MediaRecorder;
  audio?: AudioContext;
  getLevel: () => number;
  startedAt: number;
};

/** Reads how loud the stream is. Recording works without it, so it's allowed to fail. */
function listen(stream: MediaStream): Pick<Session, "audio" | "getLevel"> {
  try {
    const audio = new AudioContext();
    const analyser = audio.createAnalyser();
    analyser.fftSize = 1024;
    audio.createMediaStreamSource(stream).connect(analyser);
    void audio.resume();
    const samples = new Float32Array(analyser.fftSize);
    return {
      audio,
      getLevel: () => {
        analyser.getFloatTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) sum += sample * sample;
        // Speech is quiet as numbers go, so lift it into the range the eye can see.
        return Math.min(1, (Math.sqrt(sum / samples.length) * 5) ** 0.7);
      },
    };
  } catch {
    return { getLevel: () => 0 };
  }
}

function release(session: Session | null) {
  if (!session) return;
  for (const track of session.stream.getTracks()) track.stop();
  if (session.audio && session.audio.state !== "closed") void session.audio.close();
}

function problemOf(error: unknown): keyof VoiceLabels {
  const name = error instanceof Error || error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "blocked";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "missing";
  return "failed";
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

const iconProps = {
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const roundButton =
  "grid size-6 shrink-0 cursor-pointer place-items-center rounded-full outline-none transition-[background-color,color,scale] duration-(--duration-fast) active:scale-90 focus-visible:ring-2 focus-visible:ring-ring";

/** Seconds of silence before it says so. */
const QUIET_AFTER = 3;

function VoiceInput({
  onRecord,
  transcribe: transcribeProp,
  onTranscript,
  onStatusChange,
  maxDuration = 300,
  disabled,
  waveform = "bars",
  labels: labelsProp,
  className,
  onKeyDown,
  ...props
}: VoiceInputProps) {
  const labels = { ...defaultLabels, ...labelsProp };
  const reduced = useReducedMotionConfig();
  const root = React.useRef<HTMLDivElement>(null);
  const [status, setStatusState] = React.useState<VoiceStatus>("idle");
  const [problem, setProblem] = React.useState<keyof VoiceLabels>("failed");
  const [seconds, setSeconds] = React.useState(0);
  const [quiet, setQuiet] = React.useState(false);
  const session = React.useRef<Session | null>(null);
  const request = React.useRef<AbortController | null>(null);
  // A recording whose words couldn't be fetched, to try again.
  const kept = React.useRef<{ audio: Blob; duration: number } | null>(null);
  // Goes up whenever it starts or stops, so that late answers can tell they're too late.
  const run = React.useRef(0);

  // Recordings take a while, so these are read when they're needed, not when it started.
  const handlers = React.useRef({ onRecord, transcribe: transcribeProp, onTranscript });
  handlers.current = { onRecord, transcribe: transcribeProp, onTranscript };

  const setStatus = (next: VoiceStatus) => {
    setStatusState(next);
    onStatusChange?.(next);
  };

  const stopEverything = React.useCallback(() => {
    run.current++;
    request.current?.abort();
    request.current = null;
    const current = session.current;
    session.current = null;
    if (current && current.recorder.state !== "inactive") current.recorder.stop();
    release(current);
  }, []);
  React.useEffect(() => stopEverything, [stopEverything]);

  const fail = (reason: keyof VoiceLabels) => {
    setProblem(reason);
    setStatus("error");
  };

  async function start() {
    stopEverything();
    kept.current = null;
    const id = run.current;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined")
      return fail("unsupported");
    setStatus("starting");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (id !== run.current) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const startedAt = performance.now();
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = () => {
        // Cancelled, rather than finished.
        if (id !== run.current) return;
        const length = (performance.now() - startedAt) / 1000;
        release(session.current);
        session.current = null;
        void deliver(new Blob(chunks, { type: recorder.mimeType }), length);
      };
      recorder.start();
      session.current = { stream, recorder, startedAt, ...listen(stream) };
      setSeconds(0);
      setQuiet(false);
      setStatus("recording");
    } catch (error) {
      for (const track of stream?.getTracks() ?? []) track.stop();
      if (id === run.current) fail(problemOf(error));
    }
  }

  async function deliver(audio: Blob, length: number, again = false) {
    if (!again) handlers.current.onRecord?.(audio, { duration: length });
    const { transcribe } = handlers.current;
    if (!transcribe) return setStatus("idle");
    const id = run.current;
    const controller = new AbortController();
    request.current = controller;
    kept.current = { audio, duration: length };
    setStatus("transcribing");
    try {
      const text = await transcribe(audio, { duration: length, signal: controller.signal });
      if (id !== run.current) return;
      kept.current = null;
      setStatus("idle");
      handlers.current.onTranscript?.(text);
    } catch {
      if (id === run.current) fail("transcribeFailed");
    }
  }

  function cancel() {
    stopEverything();
    kept.current = null;
    setStatus("idle");
  }

  const finish = React.useCallback(() => {
    if (session.current?.recorder.state === "recording") session.current.recorder.stop();
  }, []);

  const recording = status === "recording";
  React.useEffect(() => {
    if (!recording) return;
    let heardAt = performance.now();
    const timer = setInterval(() => {
      const current = session.current;
      if (!current) return;
      const now = performance.now();
      if (current.getLevel() > 0.04) heardAt = now;
      setQuiet(current.audio !== undefined && now - heardAt > QUIET_AFTER * 1000);
      const passed = (now - current.startedAt) / 1000;
      setSeconds(Math.min(passed, maxDuration));
      if (passed >= maxDuration) finish();
    }, 100);
    return () => clearInterval(timer);
  }, [recording, maxDuration, finish]);

  // The buttons swap places, so the focus goes with them if it was here.
  const idle = status === "idle";
  const hadFocus = React.useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the status is what swaps the buttons
  React.useLayoutEffect(() => {
    if (!hadFocus.current) return;
    root.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [status]);

  const timeLeft = maxDuration - seconds;

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Escape cancels from any of its buttons
    <div
      ref={root}
      data-slot="voice-input"
      data-status={status}
      onFocus={() => {
        hadFocus.current = true;
      }}
      onBlur={(event) => {
        // A button that's taken away loses focus to nowhere, which doesn't count as leaving.
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
          hadFocus.current = false;
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Escape" || idle || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        cancel();
      }}
      className={cn("flex min-w-0 items-center", !idle && "flex-1", className)}
      {...props}
    >
      {idle ? (
        <motion.button
          key="idle"
          type="button"
          data-autofocus
          aria-label={labels.start}
          disabled={disabled}
          onClick={start}
          initial={reduced ? false : { scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={spring.snappy}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground outline-none transition-colors duration-(--duration-fast) hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        >
          <svg aria-hidden="true" {...iconProps} className="size-4">
            <rect x="5.75" y="1.5" width="4.5" height="8" rx="2.25" />
            <path d="M3 7.5a5 5 0 0 0 10 0M8 12.5v2" />
          </svg>
        </motion.button>
      ) : (
        <motion.div
          key="busy"
          initial={
            reduced ? { opacity: 0 } : { opacity: 0, clipPath: "inset(0 100% 0 0 round 1rem)" }
          }
          animate={
            reduced ? { opacity: 1 } : { opacity: 1, clipPath: "inset(0 0% 0 0 round 1rem)" }
          }
          transition={{ duration: duration.slow, ease: ease.smooth }}
          className="flex min-h-8 min-w-0 flex-1 items-center gap-2 rounded-2xl bg-muted px-1"
        >
          <button
            type="button"
            aria-label={status === "error" ? labels.dismiss : labels.cancel}
            data-autofocus={status === "starting" || status === "transcribing" ? true : undefined}
            onClick={cancel}
            className={cn(
              roundButton,
              "text-muted-foreground hover:bg-foreground/10 hover:text-foreground",
            )}
          >
            <svg aria-hidden="true" {...iconProps} className="size-3.5">
              <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
            </svg>
          </button>
          {status === "recording" && (
            <>
              <div className="relative min-w-0 flex-1 text-primary">
                <VoiceWaveform
                  variant={waveform}
                  getLevel={() => session.current?.getLevel() ?? 0}
                  className="block"
                />
                <AnimatePresence>
                  {quiet && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 grid place-items-center truncate bg-muted text-xs text-muted-foreground"
                    >
                      {labels.quiet}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
              <span
                role="timer"
                className={cn(
                  "text-xs tabular-nums",
                  timeLeft <= 10 ? "font-medium text-destructive" : "text-muted-foreground",
                )}
              >
                {clock(seconds)}
              </span>
              <button
                type="button"
                data-autofocus
                aria-label={labels.finish}
                onClick={finish}
                className={cn(
                  roundButton,
                  "bg-primary text-primary-foreground hover:bg-primary/90",
                )}
              >
                <svg aria-hidden="true" {...iconProps} strokeWidth={2} className="size-3.5">
                  <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                </svg>
              </button>
            </>
          )}
          {(status === "starting" || status === "transcribing") && (
            <span className="flex min-w-0 flex-1 items-center gap-2 pr-2 text-xs text-muted-foreground">
              <Spinner size="sm" label="" aria-hidden="true" />
              {status === "transcribing" && <span className="truncate">{labels.transcribing}</span>}
            </span>
          )}
          {status === "error" && (
            <>
              <span role="alert" className="min-w-0 flex-1 py-1 text-xs text-destructive">
                {labels[problem]}
              </span>
              {problem !== "unsupported" && (
                <button
                  type="button"
                  data-autofocus
                  onClick={() => {
                    if (kept.current) void deliver(kept.current.audio, kept.current.duration, true);
                    else void start();
                  }}
                  className="shrink-0 cursor-pointer rounded-full px-2 py-1 text-xs font-medium outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {labels.retry}
                </button>
              )}
            </>
          )}
        </motion.div>
      )}
      <span role="status" className="sr-only">
        {status === "recording" && (quiet ? labels.quiet : labels.recording)}
        {status === "transcribing" && labels.transcribing}
      </span>
    </div>
  );
}

export {
  VoiceInput,
  type VoiceInputProps,
  type VoiceLabels,
  type VoiceStatus,
  VoiceWaveform,
  type VoiceWaveformProps,
  type VoiceWaveformVariant,
};
