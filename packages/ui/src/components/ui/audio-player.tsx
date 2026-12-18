"use client";

import * as React from "react";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";
import {
  formatTime,
  PlayPauseIcon,
  useMedia,
  useMediaFrame,
  useSeekBar,
  VolumeIcon,
} from "@/lib/media";
import { cn } from "@/lib/utils";

/**
 * Plays a sound, with its waveform as the bar you seek with.
 *
 *   <AudioPlayer src="/episode.mp3" title="Episode 12" artist="Small Hours" cover={<img … />} />
 *   <AudioPlayer src={recordingUrl} variant="compact" label="Voice message" />
 *
 * "card" has a cover, title, skip buttons and volume; "compact" is one row, for a voice
 * message. Drag along the waveform, or use the arrow keys on it. For a playlist, change `src`
 * from `onNext`, `onPrevious` and `onEnded`, and it carries on playing. Starting one player
 * pauses any other on the page, and the title shows on the phone's lock screen.
 *
 * The waveform is worked out in the browser, which means downloading the whole file. For long
 * ones, work it out beforehand with `getPeaks` and pass it as `peaks`, or turn it off with
 * `waveform={false}` for a plain bar. Files from another site need to allow it (CORS); without
 * that, they still play and show the plain bar.
 */

type Peaks = { peaks: number[]; duration: number };

/**
 * How loud a sound is along its length, as `count` numbers from 0 to 1. Takes an address or a
 * recording. Save the result to pass as `peaks`.
 */
async function getPeaks(source: string | Blob, count = 240): Promise<Peaks> {
  const data =
    typeof source === "string"
      ? await fetch(source).then((response) => {
          if (!response.ok) throw new Error(`Couldn't load the sound (${response.status})`);
          return response.arrayBuffer();
        })
      : await source.arrayBuffer();
  const audio = await new OfflineAudioContext(1, 1, 44_100).decodeAudioData(data);
  const samples = audio.getChannelData(0);
  const size = Math.max(1, samples.length / count);
  const loudness = Array.from({ length: count }, (_, index) => {
    const start = Math.floor(index * size);
    const end = Math.min(samples.length, Math.floor((index + 1) * size));
    // A few hundred samples per bar are plenty to judge by.
    const step = Math.max(1, Math.floor((end - start) / 400));
    let sum = 0;
    let taken = 0;
    for (let i = start; i < end; i += step) {
      sum += (samples[i] ?? 0) ** 2;
      taken++;
    }
    return Math.sqrt(sum / Math.max(1, taken));
  });
  const loudest = Math.max(...loudness, 0.001);
  return {
    peaks: loudness.map((level) => Math.round((level / loudest) * 1000) / 1000),
    duration: audio.duration,
  };
}

const worked = new Map<string, Promise<Peaks>>();

function usePeaks(src: string, wanted: boolean) {
  const [result, setResult] = React.useState<(Peaks & { src: string }) | null>(null);
  React.useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    let work = worked.get(src);
    if (!work) {
      work = getPeaks(src);
      worked.set(src, work);
      // A failure may be passing, so the next player may try again.
      work.catch(() => worked.delete(src));
    }
    work.then(
      (peaks) => !cancelled && setResult({ ...peaks, src }),
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [src, wanted]);
  return result?.src === src ? result : null;
}

/** Fits the peaks to as many bars as there's room for. */
function resample(peaks: number[], count: number) {
  return Array.from({ length: count }, (_, index) => {
    const start = Math.floor((index * peaks.length) / count);
    const end = Math.max(start + 1, Math.floor(((index + 1) * peaks.length) / count));
    return Math.max(0, ...peaks.slice(start, end));
  });
}

const BAR = 3;
const GAP = 2;

const Bars = React.memo(function Bars({ levels }: { levels: number[] }) {
  return (
    <span className="absolute inset-0 flex items-center justify-between">
      {levels.map((level, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a bar is its position
          key={index}
          style={{ height: `max(${BAR}px, ${Math.round(level * 100)}%)`, width: BAR }}
          className="rounded-full bg-current transition-[height] duration-(--duration-slow) ease-(--ease-spring) motion-reduce:transition-none"
        />
      ))}
    </span>
  );
});

type WaveformProps = {
  media: ReturnType<typeof useMedia<HTMLAudioElement>>;
  duration: number;
  /** Null for a plain bar. */
  peaks: number[] | null;
  label: string;
  className?: string;
};

function Waveform({ media, duration, peaks, label, className }: WaveformProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const played = React.useRef<HTMLSpanElement>(null);
  const [count, setCount] = React.useState(48);
  const { props, hover } = useSeekBar({
    time: media.time,
    duration,
    onSeek: media.seek,
    label,
  });

  React.useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth) {
        setCount(Math.max(8, Math.floor((element.clientWidth + GAP) / (BAR + GAP))));
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useMediaFrame(media.element, (time) => {
    const share = duration > 0 ? Math.min(1, time / duration) : 0;
    played.current?.style.setProperty("clip-path", `inset(0 ${(1 - share) * 100}% 0 0)`);
  });

  const levels = React.useMemo(
    () => (peaks ? resample(peaks, count) : new Array<number>(count).fill(0)),
    [peaks, count],
  );
  const bars = <Bars levels={levels} />;

  return (
    <div
      ref={root}
      data-slot="audio-waveform"
      className={cn(
        "relative min-w-0 cursor-pointer touch-none rounded-sm outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-surface aria-disabled:cursor-default",
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="absolute inset-0 text-foreground/20">
        {bars}
      </span>
      <span
        ref={played}
        aria-hidden="true"
        style={{ clipPath: "inset(0 100% 0 0)" }}
        className="absolute inset-0 text-primary"
      >
        {bars}
      </span>
      {hover !== null && (
        <span
          aria-hidden="true"
          style={{ left: `${hover * 100}%` }}
          className="pointer-events-none absolute inset-y-0 w-px bg-foreground/50"
        >
          <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 rounded-md bg-foreground px-1.5 py-0.5 text-xs text-background tabular-nums">
            {formatTime(hover * duration)}
          </span>
        </span>
      )}
    </div>
  );
}

const RATES = [1, 1.25, 1.5, 2, 0.75];

type ButtonProps = React.ComponentProps<"button"> & { label: string };

function PlayerButton({ label, className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none select-none",
        "[transition:scale_var(--duration-slow)_var(--ease-spring),background-color_var(--duration-fast),color_var(--duration-fast)]",
        "hover:bg-accent hover:text-foreground active:scale-90 motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-5",
        className,
      )}
      {...props}
    />
  );
}

const solid =
  "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground";

function TrackIcon({ direction }: { direction: "previous" | "next" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={direction === "previous" ? "rotate-180" : undefined}
    >
      <path d="M6 6v12l9-6zM18 6v12" />
    </svg>
  );
}

type AudioPlayerProps = Omit<React.ComponentProps<"div">, "title"> & {
  src: string;
  title?: string;
  artist?: string;
  /** Something square, such as an `<img>`. */
  cover?: React.ReactNode;
  /** The cover's address, for the phone's lock screen. */
  artwork?: string;
  variant?: "card" | "compact";
  /** What it's called for screen readers. Default the title, or "Audio". */
  label?: string;
  /** Show the waveform rather than a plain bar. Default true. */
  waveform?: boolean;
  /** The waveform, worked out beforehand with getPeaks. */
  peaks?: number[];
  /** In seconds, for recordings that don't say how long they are. */
  duration?: number;
  onPrevious?: () => void;
  onNext?: () => void;
  onEnded?: () => void;
};

function AudioPlayer({
  src,
  title,
  artist,
  cover,
  artwork,
  variant = "card",
  label = title ?? "Audio",
  waveform = true,
  peaks: givenPeaks,
  duration: givenDuration,
  onPrevious,
  onNext,
  onEnded,
  className,
  ...props
}: AudioPlayerProps) {
  const media = useMedia<HTMLAudioElement>();
  const { element, playing, waiting, failed, time, muted, volume, rate } = media;
  const found = usePeaks(src, waveform && !givenPeaks);
  const duration =
    media.duration > 0 && Number.isFinite(media.duration)
      ? media.duration
      : (givenDuration ?? found?.duration ?? 0);

  // Another track while one was playing, or straight after it ended, starts by itself.
  const going = React.useRef(false);
  const loaded = React.useRef(src);
  React.useEffect(() => {
    if (playing) going.current = true;
    else if (element?.paused && !element.ended && loaded.current === src) going.current = false;
  }, [playing, element, src]);
  React.useEffect(() => {
    if (loaded.current === src) return;
    loaded.current = src;
    if (going.current) void element?.play()?.catch(() => {});
  }, [src, element]);

  const handlers = React.useRef({ onPrevious, onNext });
  handlers.current = { onPrevious, onNext };
  const hasPrevious = Boolean(onPrevious);
  const hasNext = Boolean(onNext);
  React.useEffect(() => {
    if (!playing || !title || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({
      title,
      artist,
      artwork: artwork ? [{ src: artwork }] : [],
    });
    session.setActionHandler(
      "previoustrack",
      hasPrevious ? () => handlers.current.onPrevious?.() : null,
    );
    session.setActionHandler("nexttrack", hasNext ? () => handlers.current.onNext?.() : null);
  }, [playing, title, artist, artwork, hasPrevious, hasNext]);

  const play = (
    <PlayerButton
      label={failed ? "Try again" : playing ? "Pause" : "Play"}
      onClick={failed ? media.reload : media.toggle}
      className={cn(solid, variant === "card" ? "size-11 [&_svg]:size-6" : "size-10")}
    >
      {waiting ? (
        <Spinner />
      ) : failed ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 4v4.5h4.5" />
        </svg>
      ) : (
        <PlayPauseIcon playing={playing} />
      )}
    </PlayerButton>
  );
  const speed = (
    <PlayerButton
      label={`Speed: ${rate}×`}
      onClick={() => media.setRate(RATES[(RATES.indexOf(rate) + 1) % RATES.length] ?? 1)}
      className="w-11 text-xs font-medium tabular-nums"
    >
      {rate}×
    </PlayerButton>
  );
  const bar = (className: string) => (
    <Waveform
      media={media}
      duration={duration}
      peaks={waveform ? (givenPeaks ?? found?.peaks ?? null) : null}
      label={`Seek in ${label}`}
      className={className}
    />
  );
  const problem = failed && (
    <p role="alert" className="text-xs text-destructive">
      This couldn't be played.
    </p>
  );

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would be a form's
    <div
      role="group"
      aria-label={label}
      data-slot="audio-player"
      data-variant={variant}
      data-playing={playing || undefined}
      className={cn(
        "w-full border bg-surface text-surface-foreground",
        variant === "card"
          ? "grid max-w-md gap-4 rounded-2xl p-4 shadow-xs"
          : "flex max-w-sm items-center gap-3 rounded-full py-1.5 pr-2 pl-1.5",
        className,
      )}
      {...props}
    >
      {/* biome-ignore lint/a11y/useMediaCaption: sound only; put a transcript next to it */}
      <audio ref={media.ref} src={src} preload="metadata" onEnded={onEnded} />
      {variant === "compact" ? (
        <>
          {play}
          {problem || bar("h-7 flex-1")}
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {formatTime(playing || time > 0 ? time : duration)}
          </span>
          {speed}
        </>
      ) : (
        <>
          <div className="flex min-w-0 items-center gap-3">
            {cover && (
              <div
                aria-hidden="true"
                className="size-14 shrink-0 overflow-hidden rounded-lg bg-muted [&>*]:size-full [&>img]:object-cover"
              >
                {cover}
              </div>
            )}
            <div className="grid min-w-0 flex-1">
              {title && <p className="truncate font-medium">{title}</p>}
              {artist && <p className="truncate text-sm text-muted-foreground">{artist}</p>}
              {problem}
            </div>
          </div>
          <div className="grid gap-1.5">
            {bar("h-12")}
            <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
              <span>{formatTime(time)}</span>
              <span>{duration ? formatTime(duration) : "–:––"}</span>
            </div>
          </div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center">
            <div className="flex">{speed}</div>
            <div className="flex items-center gap-1.5">
              {onPrevious && (
                <PlayerButton label="Previous" onClick={onPrevious}>
                  <TrackIcon direction="previous" />
                </PlayerButton>
              )}
              {play}
              {onNext && (
                <PlayerButton label="Next" onClick={onNext}>
                  <TrackIcon direction="next" />
                </PlayerButton>
              )}
            </div>
            <div className="flex items-center justify-end gap-1">
              <PlayerButton label={muted ? "Unmute" : "Mute"} onClick={media.toggleMuted}>
                <VolumeIcon volume={volume} muted={muted} />
              </PlayerButton>
              <Slider
                aria-label="Volume"
                value={[muted ? 0 : Math.round(volume * 100)]}
                onValueChange={([next = 0]) => media.setVolume(next / 100)}
                formatValue={(value) => `${value}%`}
                className="w-16 pointer-coarse:hidden [&_[data-slot=slider-thumb]]:size-3.5"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export { AudioPlayer, type AudioPlayerProps, getPeaks };
