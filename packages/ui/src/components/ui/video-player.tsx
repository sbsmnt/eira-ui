"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { spring, duration as time } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A video with its own controls: chapters, captions, speed, picture in picture and full
 * screen. They fade away while it plays and come back when you move or press a key.
 *
 *   <VideoPlayer
 *     src="/tour.mp4"
 *     poster="/tour.jpg"
 *     title="A tour of the workshop"
 *     chapters={[{ start: 0, title: "Outside" }, { start: 42, title: "The kiln" }]}
 *     captions={[{ src: "/tour.en.vtt", lang: "en", label: "English", default: true }]}
 *   />
 *
 * Keys work while the player has focus: Space or K plays, J and L skip ten seconds, the left
 * and right arrows five, up and down change the volume, M mutes, C turns captions on and off,
 * F fills the screen and 0 to 9 jump to a tenth. On a phone, tap twice on either side to skip.
 *
 * `preview` shows the picture at the point you hover on the bar, from a second copy of the
 * video. Captions are WebVTT files, and add them: many people watch without sound. Files from
 * another site need `crossOrigin="anonymous"` for their captions to load.
 */

type VideoChapter = { start: number; title: string };

type VideoCaptions = {
  /** A WebVTT file. */
  src: string;
  /** The language's code, such as "en". */
  lang: string;
  /** Its name in the menu, such as "English". */
  label: string;
  /** On from the start. */
  default?: boolean;
};

type Segment = { start: number; end: number; title?: string };

/** The chapters as stretches that cover the whole video. */
function segmentsOf(chapters: VideoChapter[], duration: number): Segment[] {
  const starts = chapters
    .filter(({ start }) => start >= 0 && (start < duration || start === 0))
    .sort((a, b) => a.start - b.start);
  const all: { start: number; title?: string }[] =
    starts[0]?.start === 0 ? starts : [{ start: 0 }, ...starts];
  return all.map((chapter, index) => ({
    ...chapter,
    end: all[index + 1]?.start ?? duration,
  }));
}

/** How much of a stretch a time covers, from 0 to 1. */
const share = ({ start, end }: Segment, at: number) =>
  end > start ? Math.min(1, Math.max(0, (at - start) / (end - start))) : 0;

type Media = ReturnType<typeof useMedia<HTMLVideoElement>>;

type SeekBarProps = {
  media: Media;
  chapters: VideoChapter[];
  previewSrc?: string;
  onDragChange: (dragging: boolean) => void;
};

function SeekBar({ media, chapters, previewSrc, onDragChange }: SeekBarProps) {
  const { element, time: at, duration, buffered } = media;
  const segments = React.useMemo(() => segmentsOf(chapters, duration), [chapters, duration]);
  const fills = React.useRef<(HTMLSpanElement | null)[]>([]);
  const knob = React.useRef<HTMLSpanElement>(null);
  const { props, hover, dragging } = useSeekBar({ time: at, duration, onSeek: media.seek });
  const pointed = hover === null ? null : hover * duration;
  const under = segments.find(({ end }) => pointed !== null && pointed < end) ?? segments.at(-1);

  React.useEffect(() => onDragChange(dragging), [dragging, onDragChange]);

  useMediaFrame(element, (now, total) => {
    for (const [index, segment] of segments.entries()) {
      const fill = fills.current[index];
      if (fill) fill.style.scale = `${share(segment, now)} 1`;
    }
    const along = Number.isFinite(total) && total > 0 ? now / total : 0;
    if (knob.current) knob.current.style.left = `${along * 100}%`;
  });

  return (
    <div
      data-slot="video-seek"
      className="group/seek relative flex h-5 cursor-pointer touch-none items-center outline-none select-none"
      {...props}
    >
      <span aria-hidden="true" className="flex w-full gap-0.5">
        {segments.map((segment, index) => (
          <span
            key={segment.start}
            style={{ flexGrow: segment.end - segment.start || 1 }}
            className={cn(
              "relative h-1 basis-0 overflow-hidden rounded-full bg-white/25 [transition:scale_var(--duration-slow)_var(--ease-spring)] group-hover/seek:scale-y-150 group-focus-visible/seek:scale-y-150",
              hover !== null && segments.length > 1 && segment === under && "scale-y-200!",
            )}
          >
            <span
              style={{ scale: `${share(segment, buffered)} 1` }}
              className="absolute inset-0 origin-left bg-white/30 transition-[scale] duration-(--duration-slow)"
            />
            <span
              ref={(node) => {
                fills.current[index] = node;
              }}
              style={{ scale: "0 1" }}
              className="absolute inset-0 origin-left bg-primary"
            />
          </span>
        ))}
      </span>
      <span
        ref={knob}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute size-3.5 -translate-x-1/2 scale-0 rounded-full bg-white shadow-md [transition:scale_var(--duration-slow)_var(--ease-spring)]",
          "group-hover/seek:scale-100 group-focus-visible/seek:scale-100 group-focus-visible/seek:ring-4 group-focus-visible/seek:ring-ring/60",
          dragging && "scale-125!",
        )}
      />
      {hover !== null && pointed !== null && (
        <SeekHint at={hover} title={under?.title} time={pointed} src={previewSrc} />
      )}
    </div>
  );
}

type SeekHintProps = { at: number; title?: string; time: number; src?: string };

/** What's at the point under the pointer. It stops at the edges rather than sticking out. */
function SeekHint({ at, title, time: seconds, src }: SeekHintProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const picture = React.useRef<HTMLVideoElement>(null);
  const wanted = React.useRef(seconds);
  wanted.current = seconds;

  React.useLayoutEffect(() => {
    const hint = ref.current;
    const bar = hint?.parentElement;
    if (!hint || !bar) return;
    const half = hint.offsetWidth / 2;
    const width = bar.clientWidth;
    hint.style.left = `${Math.max(half, Math.min(width - half, at * width))}px`;
  });

  React.useEffect(() => {
    const video = picture.current;
    // One jump at a time: asking again before it's done would never show anything.
    if (video && !video.seeking && video.readyState > 0) video.currentTime = seconds;
  }, [seconds]);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute bottom-full mb-2 grid -translate-x-1/2 justify-items-center gap-1 text-xs font-medium whitespace-nowrap text-white text-shadow-sm"
    >
      {src && (
        <video
          ref={picture}
          src={src}
          muted
          playsInline
          preload="auto"
          onLoadedMetadata={(event) => {
            event.currentTarget.currentTime = wanted.current;
          }}
          onSeeked={(event) => {
            const video = event.currentTarget;
            if (Math.abs(video.currentTime - wanted.current) > 0.3) {
              video.currentTime = wanted.current;
            }
          }}
          className="h-20 rounded-md border-2 border-white bg-black shadow-lg"
        />
      )}
      {title && <span>{title}</span>}
      <span className="rounded-md bg-black/60 px-1.5 py-0.5 tabular-nums">
        {formatTime(seconds)}
      </span>
    </span>
  );
}

type ControlProps = React.ComponentProps<"button"> & { label: string };

function Control({ label, className, ...props }: ControlProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-white outline-none",
        "[transition:scale_var(--duration-slow)_var(--ease-spring),background-color_var(--duration-fast)] hover:bg-white/15 active:scale-90 motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-white [&_svg]:size-5",
        className,
      )}
      {...props}
    />
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}

const icons = {
  captions:
    "M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM7 15h4m4 0h2M7 11h2m4 0h4",
  picture:
    "M21 10V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h5m5-5h5a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z",
  expand: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  shrink: "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5",
  speed: "M12 14l4-5M5.6 18.4a9 9 0 1 1 12.8 0",
};

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
const HIDE_AFTER = 2500;

type IOSVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

type VideoPlayerProps = Omit<React.ComponentProps<"video">, "controls" | "title" | "ref"> & {
  src: string;
  /** What it's called, for screen readers and at the top of the picture. */
  title: string;
  chapters?: VideoChapter[];
  captions?: VideoCaptions[];
  /** Show the picture at the point you hover on the bar. Loads the video twice. */
  preview?: boolean;
};

const none: never[] = [];

function VideoPlayer({
  src,
  title,
  chapters = none,
  captions = none,
  preview = false,
  className,
  onClick,
  ...props
}: VideoPlayerProps) {
  const media = useMedia<HTMLVideoElement>();
  const { element, playing, waiting, failed, duration, muted, volume, rate } = media;
  const reduced = useReducedMotionConfig();
  const [root, setRoot] = React.useState<HTMLElement | null>(null);
  const [started, setStarted] = React.useState(false);
  const [awake, setAwake] = React.useState(true);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const [full, setFull] = React.useState(false);
  const [canFloat, setCanFloat] = React.useState(false);
  const [flash, setFlash] = React.useState<{ id: number; side: -1 | 0 | 1; text: string }>();
  const [track, setTrack] = React.useState(() => captions.findIndex((each) => each.default));
  const lastTrack = React.useRef(Math.max(0, track));
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastTap = React.useRef({ at: 0, side: 0 });

  const shown = !playing || awake || menuOpen || dragging;

  const wake = React.useCallback(() => {
    clearTimeout(timer.current);
    setAwake(true);
    timer.current = setTimeout(() => setAwake(false), HIDE_AFTER);
  }, []);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  React.useEffect(() => {
    if (!playing) return;
    setStarted(true);
    wake();
  }, [playing, wake]);

  React.useEffect(() => {
    setCanFloat(document.pictureInPictureEnabled === true);
    const change = () => setFull(root !== null && document.fullscreenElement === root);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, [root]);

  const say = (text: string, side: -1 | 0 | 1 = 0) =>
    setFlash((was) => ({ id: (was?.id ?? 0) + 1, side, text }));
  const skip = (seconds: number) => {
    media.skip(seconds);
    say(`${seconds > 0 ? "+" : "−"}${Math.abs(seconds)}s`, seconds > 0 ? 1 : -1);
  };
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (root?.requestFullscreen) void root.requestFullscreen().catch(() => {});
    // iPhones only let the video itself fill the screen, with their own controls.
    else (element as IOSVideo | null)?.webkitEnterFullscreen?.();
  };
  const toggleFloat = () => {
    if (document.pictureInPictureElement) void document.exitPictureInPicture();
    else void element?.requestPictureInPicture().catch(() => {});
  };
  const pickTrack = (index: number) => {
    if (index >= 0) lastTrack.current = index;
    setTrack(index);
  };
  const toggleCaptions = () => pickTrack(track >= 0 ? -1 : lastTrack.current);

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (!event.currentTarget.contains(target) || target.closest("[role=menu]")) return;
    wake();
    // Space presses the button that has the focus, as anywhere else.
    if (event.key === " " && target.closest("button")) return;
    const louder = (by: number) => {
      const next = Math.min(1, Math.max(0, (muted ? 0 : volume) + by));
      media.setVolume(next);
      say(`Volume ${Math.round(next * 100)}%`);
    };
    const actions: Record<string, () => void> = {
      " ": media.toggle,
      k: media.toggle,
      j: () => skip(-10),
      l: () => skip(10),
      ArrowLeft: () => skip(-5),
      ArrowRight: () => skip(5),
      ArrowUp: () => louder(0.1),
      ArrowDown: () => louder(-0.1),
      m: () => {
        media.toggleMuted();
        say(muted ? "Sound on" : "Sound off");
      },
      c: () => {
        if (captions.length === 0) return;
        toggleCaptions();
        say(track >= 0 ? "Captions off" : "Captions on");
      },
      f: toggleFull,
    };
    const digit = /^\d$/.test(event.key) ? Number(event.key) : null;
    const action =
      actions[event.key.length === 1 ? event.key.toLowerCase() : event.key] ??
      (digit !== null && Number.isFinite(duration)
        ? () => media.seek((digit / 10) * duration)
        : undefined);
    if (!action) return;
    event.preventDefault();
    action();
  };

  const onPictureClick = (event: React.MouseEvent<HTMLVideoElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if ((event.nativeEvent as PointerEvent).pointerType !== "touch") return media.toggle();
    // On a phone, a tap shows or hides the controls and two quick ones skip.
    const box = event.currentTarget.getBoundingClientRect();
    const along = (event.clientX - box.left) / box.width;
    const side = along < 0.35 ? -1 : along > 0.65 ? 1 : 0;
    const { at, side: before } = lastTap.current;
    const again = event.timeStamp - at < 320 && side === before;
    lastTap.current = { at: event.timeStamp, side };
    if (!started) media.play();
    else if (again && side !== 0) skip(side * 10);
    else if (shown && playing) setAwake(false);
    else wake();
  };

  return (
    <section
      ref={setRoot}
      aria-label={title}
      // Focusable by clicking, so the keys work straight afterwards.
      tabIndex={-1}
      data-slot="video-player"
      data-controls={shown || undefined}
      onKeyDown={onKeyDown}
      onFocus={wake}
      onPointerMove={(event) => event.pointerType !== "touch" && wake()}
      onPointerLeave={(event) => event.pointerType !== "touch" && setAwake(false)}
      className={cn(
        // Always in the dark theme: the controls sit on the picture.
        "dark group/video relative isolate aspect-video w-full overflow-hidden rounded-xl bg-black text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
        full && "rounded-none",
        !shown && "cursor-none",
        className,
      )}
    >
      <video
        playsInline
        preload="metadata"
        {...props}
        ref={media.ref}
        src={src}
        onClick={onPictureClick}
        onDoubleClick={(event) => {
          if ((event.nativeEvent as PointerEvent).pointerType !== "touch") toggleFull();
        }}
        className="size-full object-contain"
      >
        {captions.map(({ src: file, lang, label }) => (
          <track key={file} kind="subtitles" src={file} srcLang={lang} label={label} />
        ))}
      </video>

      <Captions element={element} track={track} raised={shown && started} />

      <AnimatePresence>
        {flash && (
          <motion.span
            key={flash.id}
            aria-hidden="true"
            initial={{ opacity: 0, scale: reduced ? 1 : 0.7 }}
            animate={{ opacity: [0, 1, 1, 0], scale: 1 }}
            transition={{
              opacity: { duration: 0.8, times: [0, 0.15, 0.7, 1] },
              scale: spring.snappy,
            }}
            onAnimationComplete={() => setFlash((was) => (was?.id === flash.id ? undefined : was))}
            exit={{ opacity: 0, transition: { duration: 0 } }}
            className={cn(
              "pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full bg-black/60 px-4 py-2 text-sm font-medium text-white tabular-nums",
              flash.side === 0 && "left-1/2 -translate-x-1/2",
              flash.side < 0 && "left-[12%]",
              flash.side > 0 && "right-[12%]",
            )}
          >
            {flash.text}
          </motion.span>
        )}
      </AnimatePresence>

      {waiting && (
        <span className="pointer-events-none absolute inset-0 grid place-items-center text-white [&_svg]:size-10">
          <Spinner />
        </span>
      )}

      <AnimatePresence>
        {!started && !failed && (
          <motion.button
            type="button"
            aria-label={`Play ${title}`}
            onClick={() => {
              media.play();
              // This button is about to go, and the keys should work straight away.
              root?.focus({ preventScroll: true });
            }}
            exit={{ opacity: 0, scale: reduced ? 1 : 1.4, transition: { duration: time.slow } }}
            whileHover={reduced ? undefined : { scale: 1.08 }}
            whileTap={reduced ? undefined : { scale: 0.94 }}
            transition={spring.bouncy}
            className="absolute inset-0 m-auto grid size-18 cursor-pointer place-items-center rounded-full bg-white/90 text-black shadow-xl outline-none focus-visible:ring-4 focus-visible:ring-ring"
          >
            <PlayPauseIcon playing={false} className="size-9" />
          </motion.button>
        )}
      </AnimatePresence>

      {failed && (
        <div
          role="alert"
          className="absolute inset-0 grid place-content-center justify-items-center gap-3 bg-black/80 p-6 text-center text-sm text-white"
        >
          This video couldn't be played.
          <button
            type="button"
            onClick={media.reload}
            className="cursor-pointer rounded-full bg-white px-4 py-2 font-medium text-black outline-none hover:bg-white/90 focus-visible:ring-2 focus-visible:ring-ring"
          >
            Try again
          </button>
        </div>
      )}

      {started && !failed && (
        <div
          data-slot="video-controls"
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 via-black/40 to-transparent px-3 pt-16 pb-2 transition-[opacity,translate] duration-(--duration-slow) ease-(--ease-smooth) sm:px-4",
            "has-focus-visible:translate-y-0 has-focus-visible:opacity-100",
            !shown && "translate-y-2 opacity-0 motion-reduce:translate-y-0",
          )}
        >
          <div className={cn(shown && "pointer-events-auto")}>
            <SeekBar
              media={media}
              chapters={chapters}
              previewSrc={preview ? src : undefined}
              onDragChange={setDragging}
            />
            <div className="flex items-center gap-0.5">
              <Control label={playing ? "Pause" : "Play"} onClick={media.toggle}>
                <PlayPauseIcon playing={playing} />
              </Control>
              <div className="group/volume flex items-center">
                <Control label={muted ? "Unmute" : "Mute"} onClick={media.toggleMuted}>
                  <VolumeIcon volume={volume} muted={muted} />
                </Control>
                <div className="w-0 overflow-hidden opacity-0 transition-[width,opacity] duration-(--duration-slow) ease-(--ease-smooth) group-focus-within/volume:w-20 group-focus-within/volume:opacity-100 group-hover/volume:w-20 group-hover/volume:opacity-100 pointer-coarse:hidden">
                  <Slider
                    aria-label="Volume"
                    value={[muted ? 0 : Math.round(volume * 100)]}
                    onValueChange={([next = 0]) => media.setVolume(next / 100)}
                    formatValue={(value) => `${value}%`}
                    className="mx-2 w-16 [&_[data-slot=slider-range]]:bg-white [&_[data-slot=slider-thumb]]:size-3 [&_[data-slot=slider-thumb]]:border-white [&_[data-slot=slider-thumb]]:bg-white [&_[data-slot=slider-track]]:h-1 [&_[data-slot=slider-track]]:bg-white/30"
                  />
                </div>
              </div>
              <span className="ml-1 text-xs whitespace-nowrap text-white tabular-nums">
                {formatTime(media.time)}
                <span className="text-white/65"> / {formatTime(duration)}</span>
              </span>
              <ChapterName chapters={chapters} time={media.time} />
              <span className="ml-auto flex items-center">
                {captions.length > 0 && (
                  <Control
                    label="Captions"
                    aria-pressed={track >= 0}
                    onClick={toggleCaptions}
                    className="relative after:absolute after:bottom-1 after:h-0.5 after:w-4 after:scale-x-0 after:rounded-full after:bg-primary after:transition-[scale] after:duration-(--duration-base) aria-pressed:after:scale-x-100"
                  >
                    <Icon d={icons.captions} />
                  </Control>
                )}
                <DropdownMenu modal={false} open={menuOpen} onOpenChange={setMenuOpen}>
                  <DropdownMenuTrigger asChild>
                    <Control label="Settings">
                      <Icon d={icons.speed} />
                    </Control>
                  </DropdownMenuTrigger>
                  {/* In full screen, only what's inside the player shows. */}
                  <DropdownMenuContent
                    side="top"
                    align="end"
                    portalProps={{ container: full ? root : undefined }}
                    className="min-w-40"
                  >
                    <DropdownMenuLabel>Speed</DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                      value={String(rate)}
                      onValueChange={(next) => media.setRate(Number(next))}
                    >
                      {RATES.map((each) => (
                        <DropdownMenuRadioItem key={each} value={String(each)}>
                          {each === 1 ? "Normal" : `${each}×`}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                    {captions.length > 1 && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuLabel>Captions</DropdownMenuLabel>
                        <DropdownMenuRadioGroup
                          value={String(track)}
                          onValueChange={(next) => pickTrack(Number(next))}
                        >
                          <DropdownMenuRadioItem value="-1">Off</DropdownMenuRadioItem>
                          {captions.map(({ label, src: file }, index) => (
                            <DropdownMenuRadioItem key={file} value={String(index)}>
                              {label}
                            </DropdownMenuRadioItem>
                          ))}
                        </DropdownMenuRadioGroup>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
                {canFloat && (
                  <Control
                    label="Picture in picture"
                    onClick={toggleFloat}
                    className="max-sm:hidden"
                  >
                    <Icon d={icons.picture} />
                  </Control>
                )}
                <Control label={full ? "Leave full screen" : "Full screen"} onClick={toggleFull}>
                  <Icon d={full ? icons.shrink : icons.expand} />
                </Control>
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/** The chapter that's playing. The name rolls over when it changes. */
function ChapterName({ chapters, time: at }: { chapters: VideoChapter[]; time: number }) {
  const reduced = useReducedMotionConfig();
  const title = segmentsOf(chapters, Number.POSITIVE_INFINITY).findLast(
    ({ start }) => start <= at,
  )?.title;
  if (!title) return null;
  return (
    <span className="ml-2 grid min-w-0 overflow-hidden text-xs text-white/80 max-sm:hidden [&>*]:col-start-1 [&>*]:row-start-1">
      <AnimatePresence initial={false}>
        <motion.span
          key={title}
          initial={{ opacity: 0, y: reduced ? 0 : "100%" }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduced ? 0 : "-100%" }}
          transition={spring.smooth}
          className="truncate"
        >
          {title}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

type CaptionsProps = {
  element: HTMLVideoElement | null;
  /** The one that's on, or -1. */
  track: number;
  /** Moved up, clear of the controls. */
  raised: boolean;
};

/** Draws the captions itself, so they look the same everywhere and keep clear of the controls. */
function Captions({ element, track, raised }: CaptionsProps) {
  const [lines, setLines] = React.useState<string[]>([]);

  React.useEffect(() => {
    const tracks = element?.textTracks;
    if (!element || !tracks) return;
    const chosen = tracks[track];
    for (let i = 0; i < tracks.length; i++) {
      const each = tracks[i];
      // "hidden" still loads it and says when a line is due.
      if (each) each.mode = each === chosen ? "hidden" : "disabled";
    }
    setLines([]);
    if (!chosen) return;
    const read = () =>
      setLines(
        [...(chosen.activeCues ?? [])].flatMap((cue) =>
          // Lines can carry markup, such as <i> or a speaker's name.
          (cue as VTTCue).text.replace(/<[^>]*>/g, "").split("\n"),
        ),
      );
    // iPhones play full screen in their own player, which has to draw them.
    const native = (event: Event) => {
      chosen.mode = event.type === "webkitbeginfullscreen" ? "showing" : "hidden";
    };
    read();
    chosen.addEventListener("cuechange", read);
    element.addEventListener("webkitbeginfullscreen", native);
    element.addEventListener("webkitendfullscreen", native);
    return () => {
      chosen.removeEventListener("cuechange", read);
      element.removeEventListener("webkitbeginfullscreen", native);
      element.removeEventListener("webkitendfullscreen", native);
    };
  }, [element, track]);

  if (lines.length === 0) return null;
  return (
    <p
      data-slot="video-captions"
      className={cn(
        "pointer-events-none absolute inset-x-4 bottom-4 text-center text-sm leading-relaxed font-medium text-white transition-[translate] duration-(--duration-slow) ease-(--ease-smooth) sm:text-base",
        raised && "-translate-y-16",
      )}
    >
      {lines.map((line, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: lines have no identity beyond their order
        <span key={index} className="block">
          <span className="rounded-md bg-black/70 box-decoration-clone px-2 py-0.5">{line}</span>
        </span>
      ))}
    </p>
  );
}

export { type VideoCaptions, type VideoChapter, VideoPlayer, type VideoPlayerProps };
