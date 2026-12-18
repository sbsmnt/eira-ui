"use client";

import {
  AnimatePresence,
  animate,
  type MotionValue,
  motion,
  useAnimationFrame,
  useIsPresent,
  useMotionValue,
  useReducedMotionConfig,
  useTransform,
} from "motion/react";
import * as React from "react";
import { duration as durations, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A year in review, told as a story: full-bleed slides that play one after another, each with
 * its own colour, moving pattern and entrance.
 *
 *   <Recap label="Your 2026 in books">
 *     <RecapSlide tone="grape" pattern="rings">
 *       <RecapEyebrow>2026</RecapEyebrow>
 *       <RecapHeadline>What a year of reading</RecapHeadline>
 *     </RecapSlide>
 *     <RecapSlide tone="coral" pattern="burst" transition="wipe">
 *       <RecapText>You turned</RecapText>
 *       <RecapNumber value={12480} suffix=" pages" />
 *     </RecapSlide>
 *     <RecapSlide tone="sun" duration={9}>
 *       <RecapHeadline>Your top genres</RecapHeadline>
 *       <RecapRanking items={[{ label: "Science fiction", value: 18 }, …]} />
 *     </RecapSlide>
 *   </Recap>
 *
 * Tap the right side for the next slide and the left for the one before, swipe, or hold to
 * pause; the circle transition opens from where you tapped. Arrow keys, Home and End work too,
 * and the header has real buttons for each. It waits while it's off screen, or while something
 * inside a slide has focus. One clock drives the progress and the patterns, so pausing stops
 * everything. With reduced motion nothing plays by itself: slides fade and you move through
 * them at your own pace.
 *
 * Type scales with the frame, so the same slides work in a phone-shaped card, a wide banner or
 * the full screen. Each direct child is one slide. Put your own controls, such as a share
 * button, inside a slide and reach the player with useRecap().
 */

/* -------------------------------------------------------------------------------------------- */
/* Player                                                                                       */
/* -------------------------------------------------------------------------------------------- */

type RecapContextValue = {
  index: number;
  count: number;
  /** Whether slides are advancing by themselves right now. */
  playing: boolean;
  paused: boolean;
  setPaused: (paused: boolean) => void;
  next: () => void;
  previous: () => void;
  goTo: (index: number) => void;
  /** Back to the first slide, playing. */
  restart: () => void;
};

type InternalContextValue = RecapContextValue & {
  clock: MotionValue<number>;
  reduced: boolean;
  /** Where the last tap landed, for the circle transition. */
  origin: string;
};

const RecapContext = React.createContext<InternalContextValue | null>(null);
/** The slide's own position, kept while it plays its exit. */
const SlideIndexContext = React.createContext(0);

function useInternal() {
  const context = React.useContext(RecapContext);
  if (!context) throw new Error("Recap parts must be used inside a Recap.");
  return context;
}

/** The player's state and controls, for anything inside a Recap. */
function useRecap(): RecapContextValue {
  return useInternal();
}

const DEFAULT_DURATION = 6;
/** A press shorter than this, in ms, is a tap; a longer one is a hold. */
const TAP_TIME = 260;
const SWIPE_DISTANCE = 40;

type RecapProps = Omit<React.ComponentProps<"section">, "onChange"> & {
  /** Names the recap for screen readers, such as "Your 2026 in books". */
  label: string;
  /** Advance by itself. Default true; always off with reduced motion. */
  autoplay?: boolean;
  /** Seconds per slide, unless a slide sets its own. Default 6. */
  duration?: number;
  /** The slide shown, from 0, to control it. */
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Called once the last slide has played to its end. */
  onFinish?: () => void;
};

function Recap({
  label,
  autoplay = true,
  duration = DEFAULT_DURATION,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  onFinish,
  className,
  children,
  onKeyDown,
  ref,
  ...props
}: RecapProps) {
  const reduced = Boolean(useReducedMotionConfig());
  const slides = React.Children.toArray(children).filter((child) => React.isValidElement(child));
  const count = slides.length;

  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const stage = React.useRef<HTMLDivElement>(null);
  const [uncontrolledIndex, setUncontrolledIndex] = React.useState(defaultIndex);
  const index = Math.min(Math.max(0, indexProp ?? uncontrolledIndex), Math.max(0, count - 1));
  // Changes on restart, so the first slide plays again even when it's already showing.
  const [run, setRun] = React.useState(0);

  const [paused, setPaused] = React.useState(false);
  const [held, setHeld] = React.useState(false);
  const [focusInside, setFocusInside] = React.useState(false);
  const [onScreen, setOnScreen] = React.useState(true);
  const [finished, setFinished] = React.useState(false);
  const [origin, setOrigin] = React.useState("50% 50%");

  const automatic = autoplay && !reduced;
  const running = !paused && !held && !focusInside && onScreen;
  const playing = automatic && running && !finished;

  const slide = slides[index] as React.ReactElement<{ duration?: number }> | undefined;
  const seconds = slide?.props.duration ?? duration;

  /** Seconds the patterns have been moving for. */
  const clock = useMotionValue(0);
  const progress = useMotionValue(0);
  const elapsed = React.useRef(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: every new slide, or run, starts from zero
  React.useLayoutEffect(() => {
    elapsed.current = 0;
    progress.set(0);
    setFinished(false);
    setFocusInside(false);
  }, [index, run, progress]);

  const goTo = (target: number) => {
    const next = Math.min(Math.max(0, target), count - 1);
    if (next === index) return;
    // The focused control is about to leave; keep the keyboard in the recap.
    if (stage.current?.contains(document.activeElement)) root.current?.focus();
    if (indexProp === undefined) setUncontrolledIndex(next);
    onIndexChange?.(next);
  };
  const next = () => goTo(index + 1);
  const previous = () => {
    // On the first slide there's nothing before, so play it again.
    if (index === 0) setRun((value) => value + 1);
    else goTo(index - 1);
  };
  const restart = () => {
    setPaused(false);
    setOrigin("50% 50%");
    if (index === 0) setRun((value) => value + 1);
    else goTo(0);
  };

  const lastFrame = React.useRef(0);
  useAnimationFrame((time) => {
    // Real time rather than Motion's delta, which is capped and would run slow on a slow
    // device. The cap here stops a jump after the tab has been in the background.
    const delta = Math.min(1, Math.max(0, (time - lastFrame.current) / 1000));
    lastFrame.current = time;
    if (reduced || !running) return;
    clock.set(clock.get() + delta);
    if (!playing || count === 0 || elapsed.current >= seconds) return;
    elapsed.current += delta;
    progress.set(Math.min(1, elapsed.current / seconds));
    if (elapsed.current < seconds) return;
    if (index < count - 1) {
      setOrigin("50% 50%");
      next();
    } else {
      setFinished(true);
      onFinish?.();
    }
  });

  // Wait while scrolled out of view.
  React.useEffect(() => {
    const element = root.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setOnScreen(entry?.isIntersecting ?? true),
      { threshold: 0.3 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const press = React.useRef<{ x: number; y: number; time: number } | null>(null);

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0 || isInteractive(event.target)) return;
    press.current = { x: event.clientX, y: event.clientY, time: performance.now() };
    setHeld(true);
  };
  const release = () => {
    press.current = null;
    setHeld(false);
  };
  const onPointerUp = (event: React.PointerEvent<HTMLElement>) => {
    const from = press.current;
    release();
    if (!from) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) {
      setOrigin("50% 50%");
      if (dx < 0) next();
      else previous();
      return;
    }
    if (performance.now() - from.time > TAP_TIME || Math.hypot(dx, dy) > 12) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = box.width ? (event.clientX - box.left) / box.width : 1;
    const y = box.height ? (event.clientY - box.top) / box.height : 0.5;
    setOrigin(`${Math.round(x * 100)}% ${Math.round(y * 100)}%`);
    if (x < 0.33) previous();
    else next();
  };

  const context: InternalContextValue = {
    index,
    count,
    playing,
    paused,
    setPaused,
    next,
    previous,
    goTo,
    restart,
    clock,
    reduced,
    origin,
  };

  return (
    <RecapContext.Provider value={context}>
      <section
        ref={root}
        data-slot="recap"
        data-playing={playing || undefined}
        aria-label={label}
        aria-roledescription="recap"
        tabIndex={-1}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || isTextField(event.target)) return;
          const action = {
            ArrowRight: next,
            ArrowLeft: previous,
            Home: () => goTo(0),
            End: () => goTo(count - 1),
          }[event.key];
          if (!action) return;
          event.preventDefault();
          setOrigin("50% 50%");
          action();
        }}
        className={cn(
          // A size container, so type can follow the frame's shorter side (cqmin).
          "relative isolate aspect-[9/16] w-full max-w-sm overflow-hidden rounded-3xl bg-neutral-950 text-white outline-none select-none [container-type:size]",
          className,
        )}
        {...props}
      >
        {/* biome-ignore lint/a11y/noStaticElementInteractions: taps are a shortcut; the header's buttons and the arrow keys do the same */}
        <div
          ref={stage}
          data-slot="recap-stage"
          aria-live={playing ? "off" : "polite"}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={release}
          onPointerLeave={release}
          onContextMenu={(event) => {
            // A long press holds the slide; it shouldn't open the browser's menu.
            if (press.current) event.preventDefault();
          }}
          onFocus={() => setFocusInside(true)}
          onBlur={() => setFocusInside(false)}
          className="absolute inset-0 touch-pan-y"
        >
          <AnimatePresence initial={false}>
            <SlideIndexContext.Provider key={`${run}-${index}`} value={index}>
              {slide}
            </SlideIndexContext.Provider>
          </AnimatePresence>
        </div>
        <RecapHeader progress={progress} automatic={automatic} finished={finished} />
      </section>
    </RecapContext.Provider>
  );
}

function isInteractive(target: EventTarget) {
  return (
    target instanceof Element &&
    Boolean(target.closest("a, button, input, select, textarea, label"))
  );
}

function isTextField(target: EventTarget) {
  return target instanceof Element && Boolean(target.closest("input, select, textarea"));
}

/** Progress segments and the player's buttons, over every slide. */
function RecapHeader({
  progress,
  automatic,
  finished,
}: {
  progress: MotionValue<number>;
  automatic: boolean;
  finished: boolean;
}) {
  const { index, count, paused, setPaused, next, previous, restart } = useInternal();
  const last = index === count - 1;
  return (
    <div
      data-slot="recap-header"
      className="pointer-events-none absolute inset-x-0 top-0 z-20 grid gap-1.5 p-3 text-(--recap-header,white) transition-colors duration-(--duration-slow)"
    >
      <div aria-hidden="true" className="flex gap-1">
        {Array.from({ length: count }, (_, i) => i).map((segment) => (
          <span
            key={segment}
            className="relative h-1 flex-1 overflow-hidden rounded-full bg-current/30"
          >
            {segment < index || (segment === index && !automatic) ? (
              <span className="absolute inset-0 bg-current" />
            ) : (
              segment === index && (
                <motion.span
                  data-slot="recap-progress"
                  className="absolute inset-0 origin-left bg-current"
                  style={{ scaleX: progress }}
                />
              )
            )}
          </span>
        ))}
      </div>
      <div className="flex justify-end">
        <HeaderButton
          label="Previous slide"
          onClick={() => index > 0 && previous()}
          aria-disabled={index === 0}
        >
          <path d="m15 18-6-6 6-6" />
        </HeaderButton>
        {finished || (last && !automatic && count > 1) ? (
          <HeaderButton label="Play again" onClick={restart}>
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
          </HeaderButton>
        ) : (
          automatic && (
            <HeaderButton label={paused ? "Play" : "Pause"} onClick={() => setPaused(!paused)}>
              {paused ? <path d="M7 4.5v15l12-7.5Z" /> : <path d="M8 5v14M16 5v14" />}
            </HeaderButton>
          )
        )}
        <HeaderButton label="Next slide" onClick={next} aria-disabled={last}>
          <path d="m9 18 6-6-6-6" />
        </HeaderButton>
      </div>
    </div>
  );
}

function HeaderButton({
  label,
  children,
  ...props
}: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "pointer-events-auto inline-flex size-8 items-center justify-center rounded-full outline-none",
        "transition-[background-color,opacity,scale] duration-(--duration-fast) ease-(--ease-smooth) hover:bg-current/15 active:scale-90 focus-visible:ring-2 focus-visible:ring-current aria-disabled:opacity-35",
      )}
      {...props}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.25}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
      >
        {children}
      </svg>
    </button>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Slides                                                                                       */
/* -------------------------------------------------------------------------------------------- */

/** Each tone: background, ink on it, a quiet shape colour near the background, and an accent. */
const tones = {
  grape: [
    "oklch(0.36 0.19 300)",
    "oklch(0.96 0.04 100)",
    "oklch(0.45 0.22 305)",
    "oklch(0.86 0.2 125)",
  ],
  coral: [
    "oklch(0.74 0.17 35)",
    "oklch(0.22 0.07 20)",
    "oklch(0.8 0.14 50)",
    "oklch(0.32 0.16 290)",
  ],
  lime: [
    "oklch(0.89 0.2 122)",
    "oklch(0.24 0.06 150)",
    "oklch(0.82 0.19 130)",
    "oklch(0.45 0.22 300)",
  ],
  sky: [
    "oklch(0.8 0.11 225)",
    "oklch(0.22 0.07 260)",
    "oklch(0.86 0.09 210)",
    "oklch(0.48 0.22 20)",
  ],
  sun: ["oklch(0.87 0.17 88)", "oklch(0.25 0.07 40)", "oklch(0.81 0.17 72)", "oklch(0.48 0.2 25)"],
  ink: [
    "oklch(0.17 0.02 270)",
    "oklch(0.96 0.03 95)",
    "oklch(0.27 0.05 275)",
    "oklch(0.8 0.17 45)",
  ],
} as const;

type RecapTone = keyof typeof tones;
type RecapPattern = "rings" | "burst" | "tiles" | "bars" | "ribbons" | "none";
type RecapTransition = "circle" | "wipe" | "push" | "zoom";

const entrances: Record<RecapTransition, (origin: string) => { from: object; to: object }> = {
  circle: (origin) => ({
    from: { clipPath: `circle(0% at ${origin})` },
    // Big enough to cover the frame from any corner.
    to: { clipPath: `circle(150% at ${origin})` },
  }),
  wipe: () => ({
    from: { clipPath: "polygon(0% 100%, 100% 130%, 100% 130%, 0% 130%)" },
    to: { clipPath: "polygon(0% -30%, 100% 0%, 100% 130%, 0% 130%)" },
  }),
  push: () => ({ from: { y: "100%" }, to: { y: "0%" } }),
  zoom: () => ({ from: { opacity: 0, scale: 1.4 }, to: { opacity: 1, scale: 1 } }),
};

type RecapSlideProps = Omit<React.ComponentProps<typeof motion.div>, "children" | "transition"> & {
  /** The slide's colours. For your own, set --recap-bg, --recap-ink, --recap-shape and --recap-accent in style. */
  tone?: RecapTone;
  /** A moving pattern behind the content. */
  pattern?: RecapPattern;
  /** How the slide covers the one before. */
  transition?: RecapTransition;
  /** Seconds before moving on. Defaults to the Recap's. */
  duration?: number;
  /** Where the content sits. Default "center". */
  align?: "top" | "center" | "bottom";
  children?: React.ReactNode;
};

function RecapSlide({
  tone = "ink",
  pattern = "none",
  transition = "circle",
  duration: _duration,
  align = "center",
  className,
  style,
  children,
  ref,
  ...props
}: RecapSlideProps) {
  const { count, reduced, origin } = useInternal();
  const index = React.useContext(SlideIndexContext);
  const present = useIsPresent();
  // Read once: a later tap mustn't move the circle of a slide that's already open.
  const [entrance] = React.useState(() => entrances[transition](origin));
  const [bg, ink, shape, accent] = tones[tone];
  const element = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => element.current as HTMLDivElement, []);
  // The header sits outside the slides, so hand it this one's ink, custom colours included.
  React.useLayoutEffect(() => {
    if (!present || !element.current) return;
    const root = element.current.closest<HTMLElement>("[data-slot=recap]");
    root?.style.setProperty(
      "--recap-header",
      getComputedStyle(element.current).getPropertyValue("--recap-ink"),
    );
  }, [present]);
  return (
    <motion.div
      ref={element}
      data-slot="recap-slide"
      data-tone={tone}
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${count}`}
      inert={!present}
      initial={(reduced ? { opacity: 0 } : entrance.from) as { opacity: number }}
      animate={(reduced ? { opacity: 1 } : entrance.to) as { opacity: number }}
      // The slide before stays put, sinking a little, until this one has covered it.
      exit={reduced ? { opacity: 0 } : { scale: 0.92 }}
      transition={reduced ? { duration: durations.base } : { duration: 0.7, ease: ease.emphasized }}
      style={
        {
          "--recap-bg": bg,
          "--recap-ink": ink,
          "--recap-shape": shape,
          "--recap-accent": accent,
          zIndex: present ? 1 : 0,
          ...style,
        } as React.ComponentProps<typeof motion.div>["style"]
      }
      className={cn(
        "absolute inset-0 overflow-hidden bg-(--recap-bg) text-(--recap-ink)",
        className,
      )}
      {...props}
    >
      {pattern !== "none" && <Pattern kind={pattern} />}
      <div
        className={cn(
          "relative flex size-full flex-col gap-[4cqmin] px-[8cqmin] pt-20 pb-[9cqmin]",
          { top: "justify-start", center: "justify-center", bottom: "justify-end" }[align],
        )}
      >
        {children}
      </div>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Patterns                                                                                     */
/* -------------------------------------------------------------------------------------------- */

function Pattern({ kind }: { kind: Exclude<RecapPattern, "none"> }) {
  const Shape = { rings: Rings, burst: Burst, tiles: Tiles, bars: Bars, ribbons: Ribbons }[kind];
  return (
    <div
      aria-hidden="true"
      data-slot="recap-pattern"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <Shape />
    </div>
  );
}

/** Rings that swell outwards in turn from a corner. */
function Rings() {
  return [0, 1, 2, 3, 4].map((ring) => <Ring key={ring} ring={ring} />);
}

function Ring({ ring }: { ring: number }) {
  const { clock, reduced } = useInternal();
  const breathe = useTransform(clock, (t) => 1 + Math.sin(t * 1.4 - ring * 0.7) * 0.07);
  const size = 50 + ring * 45;
  return (
    <motion.div
      className="absolute top-full left-full"
      initial={reduced ? false : { scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ ...spring.smooth, stiffness: 90, delay: 0.25 + ring * 0.09 }}
    >
      <motion.div
        className={cn(
          "rounded-full border-[7cqmin]",
          ring === 0 ? "border-(--recap-accent) bg-(--recap-accent)" : "border-(--recap-shape)",
        )}
        style={{
          width: `${size}cqmin`,
          height: `${size}cqmin`,
          marginLeft: `${-size / 2 - 12}cqmin`,
          marginTop: `${-size / 2 - 12}cqmin`,
          scale: breathe,
        }}
      />
    </motion.div>
  );
}

/** Rays turning slowly round the middle. */
function Burst() {
  const { clock, reduced } = useInternal();
  const rotate = useTransform(clock, (t) => t * 9);
  return (
    <motion.div
      className="absolute top-1/2 left-1/2"
      initial={reduced ? false : { scale: 0, rotate: -50 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ duration: 1.1, ease: ease.smooth, delay: 0.2 }}
    >
      <motion.div
        className="-mt-[80cqmax] -ml-[80cqmax] size-[160cqmax] rounded-full bg-[repeating-conic-gradient(var(--recap-shape)_0deg_10deg,transparent_10deg_20deg)]"
        style={{ rotate }}
      />
    </motion.div>
  );
}

const TILE_COLUMNS = 4;
const tiles = Array.from({ length: 64 }, (_, i) => i);

/** Quarter circles on a grid, each turning a quarter every few seconds. */
function Tiles() {
  return (
    <div className="grid w-full grid-cols-4">
      {tiles.map((tile) => (
        <Tile key={tile} tile={tile} />
      ))}
    </div>
  );
}

function Tile({ tile }: { tile: number }) {
  const { clock, reduced } = useInternal();
  const row = Math.floor(tile / TILE_COLUMNS);
  // A fixed shuffle, the same on the server and in the browser.
  const seed = (tile * 7 + row * 3) % 11;
  const rotate = useTransform(clock, (t) => {
    const turns = t / 3 + seed / 11;
    const within = Math.min(1, (turns % 1) * 3);
    return (seed + Math.floor(turns) + (1 - (1 - within) ** 4)) * 90;
  });
  return (
    <motion.div
      className="aspect-square"
      initial={reduced ? false : { scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ ...spring.smooth, delay: 0.2 + ((tile % TILE_COLUMNS) + row) * 0.05 }}
    >
      <motion.div
        className={cn(
          "size-full rounded-tl-full",
          seed === 4 ? "bg-(--recap-accent) opacity-70" : "bg-(--recap-shape)",
        )}
        style={{ rotate }}
      />
    </motion.div>
  );
}

const bars = [0, 1, 2, 3, 4, 5, 6, 7, 8];

/** Bars rising and falling along the bottom edge. */
function Bars() {
  return (
    <div className="absolute inset-x-0 bottom-0 flex h-[55%] items-end gap-[1.5cqmin] px-[1.5cqmin]">
      {bars.map((bar) => (
        <Bar key={bar} bar={bar} />
      ))}
    </div>
  );
}

function Bar({ bar }: { bar: number }) {
  const { clock, reduced } = useInternal();
  const scaleY = useTransform(
    clock,
    (t) => 0.5 + Math.sin(t * 2.1 + bar * 1.3) * 0.22 + Math.sin(t * 3.3 + bar * 2.1) * 0.16,
  );
  return (
    <motion.div
      className="h-full flex-1 origin-bottom"
      initial={reduced ? false : { scaleY: 0 }}
      animate={{ scaleY: 1 }}
      transition={{ ...spring.smooth, delay: 0.25 + bar * 0.04 }}
    >
      <motion.div className="size-full origin-bottom bg-(--recap-shape)" style={{ scaleY }} />
    </motion.div>
  );
}

const ribbons = [0, 1, 2, 3];

/** Thick ribbons that draw across the frame, then drift. */
function Ribbons() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full"
    >
      {ribbons.map((ribbon) => (
        <Ribbon key={ribbon} ribbon={ribbon} />
      ))}
    </svg>
  );
}

function Ribbon({ ribbon }: { ribbon: number }) {
  const { clock, reduced } = useInternal();
  const d = useTransform(clock, (t) => {
    const sway = Math.sin(t * 0.9 + ribbon * 0.5) * 9;
    const y = 66 + ribbon * 10;
    return `M-10 ${y} C25 ${y - 30 + sway} 45 ${y + 26 - sway} 70 ${y - 4} S100 ${y - 34 + sway} 115 ${y - 18}`;
  });
  return (
    <motion.path
      d={d}
      fill="none"
      strokeWidth={7}
      stroke={ribbon === 1 ? "var(--recap-accent)" : "var(--recap-shape)"}
      initial={reduced ? false : { pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration: 1.3, ease: ease.smooth, delay: 0.25 + ribbon * 0.12 }}
    />
  );
}

/* -------------------------------------------------------------------------------------------- */
/* Content                                                                                      */
/* -------------------------------------------------------------------------------------------- */

type Delayed = {
  /** Seconds after the slide appears. Use it to hold a reveal back. */
  delay?: number;
};

/** Rises and fades in. The base of the quieter parts. */
function Rise({ delay = 0.4, ...props }: React.ComponentProps<typeof motion.div> & Delayed) {
  const { reduced } = useInternal();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...spring.smooth, delay }}
      {...props}
    />
  );
}

type RecapTextProps = React.ComponentProps<typeof motion.div> & Delayed;

/** A small label over the headline. */
function RecapEyebrow({ className, ...props }: RecapTextProps) {
  return (
    <Rise
      data-slot="recap-eyebrow"
      className={cn("text-[4.5cqmin] font-semibold", className)}
      {...props}
    />
  );
}

/** A supporting line. */
function RecapText({ className, delay = 0.7, ...props }: RecapTextProps) {
  return (
    <Rise
      data-slot="recap-text"
      delay={delay}
      className={cn("max-w-[34ch] text-[5.5cqmin] leading-snug font-medium text-pretty", className)}
      {...props}
    />
  );
}

type RecapHeadlineProps = Omit<React.ComponentProps<"h3">, "children"> &
  Delayed & {
    /** The words rise into place one by one. */
    children: string;
  };

function RecapHeadline({ children, delay = 0.45, className, style, ...props }: RecapHeadlineProps) {
  const { reduced } = useInternal();
  const words = children.split(/\s+/).filter(Boolean);
  return (
    <h3
      data-slot="recap-headline"
      // In style, so a text size in className doesn't reset it.
      style={{ lineHeight: 0.98, ...style }}
      className={cn("text-[14cqmin] font-extrabold tracking-tighter", className)}
      {...props}
    >
      {words.map((word, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the words of a fixed line
        <React.Fragment key={index}>
          {/* Clips the word while it rises, with room for descenders and tight letters. */}
          <span className="-mx-[0.08em] -mb-[0.18em] inline-block overflow-hidden px-[0.08em] pb-[0.18em] align-bottom">
            <motion.span
              className="inline-block origin-bottom-left"
              initial={reduced ? false : { y: "115%", rotate: 8 }}
              animate={{ y: "0%", rotate: 0 }}
              transition={{ duration: 0.65, ease: ease.smooth, delay: delay + index * 0.07 }}
            >
              {word}
            </motion.span>
          </span>{" "}
        </React.Fragment>
      ))}
    </h3>
  );
}

type RecapNumberProps = Omit<React.ComponentProps<"p">, "children" | "prefix"> &
  Delayed & {
    value: number;
    prefix?: string;
    suffix?: string;
    format?: Intl.NumberFormatOptions;
    /** Default "en-US". */
    locale?: string;
  };

/** The big number: it counts up fast, slows into place, then lands with a bump. */
function RecapNumber({
  value,
  prefix = "",
  suffix = "",
  format,
  locale = "en-US",
  delay = 0.6,
  className,
  ...props
}: RecapNumberProps) {
  const { reduced } = useInternal();
  const formatter = new Intl.NumberFormat(locale, format);
  const final = `${prefix}${formatter.format(value)}${suffix}`;
  const counted = React.useRef<HTMLSpanElement>(null);
  const write = React.useRef((_: number) => {});
  write.current = (current) => {
    const decimals = formatter.resolvedOptions().maximumFractionDigits ?? 0;
    const rounded = Number(current.toFixed(decimals));
    if (counted.current) {
      counted.current.textContent = `${prefix}${formatter.format(rounded)}${suffix}`;
    }
  };

  React.useEffect(() => {
    if (reduced) {
      write.current(value);
      return;
    }
    write.current(0);
    const controls = animate(0, value, {
      duration: COUNT_TIME,
      delay,
      ease: [0.12, 0.8, 0.2, 1],
      onUpdate: (latest) => write.current(latest),
    });
    return () => controls.stop();
  }, [value, delay, reduced]);

  return (
    <p
      data-slot="recap-number"
      className={cn(
        "text-[21cqmin] leading-none font-black tracking-tighter tabular-nums",
        className,
      )}
      {...props}
    >
      <span className="sr-only">{final}</span>
      <motion.span
        aria-hidden="true"
        className="inline-block origin-left"
        initial={reduced ? false : { opacity: 0, scale: 0.6 }}
        animate={reduced ? { opacity: 1 } : { opacity: 1, scale: [0.6, 1, 1, 1.07, 1] }}
        transition={{
          opacity: { duration: durations.base, delay },
          scale: { duration: COUNT_TIME + 0.35, times: [0, 0.2, 0.82, 0.9, 1], delay },
        }}
      >
        {/* The text is written by the effect above, so React leaves it alone. */}
        <span ref={counted} suppressHydrationWarning />
      </motion.span>
    </p>
  );
}

const COUNT_TIME = 1.8;

type RecapRankingItem = {
  label: string;
  /** Sizes the bar behind the row, against the biggest value. */
  value?: number;
  /** Shown at the end of the row instead of the value, such as "18 books". */
  detail?: React.ReactNode;
};

type RecapRankingProps = Omit<React.ComponentProps<"ol">, "children"> &
  Delayed & { items: RecapRankingItem[] };

/** A top list, revealed from the last place up to the first, which lands biggest. */
function RecapRanking({ items, delay = 0.9, className, ...props }: RecapRankingProps) {
  const { reduced } = useInternal();
  const max = Math.max(1, ...items.map((item) => item.value ?? 0));
  return (
    <ol data-slot="recap-ranking" className={cn("grid gap-[2cqmin]", className)} {...props}>
      {items.map((item, index) => {
        const first = index === 0;
        const at = delay + (items.length - 1 - index) * 0.4 + (first ? 0.3 : 0);
        return (
          <motion.li
            key={item.label}
            className={cn(
              "relative flex items-center gap-[3cqmin] overflow-hidden rounded-[2.5cqmin] px-[3.5cqmin]",
              first ? "py-[3.5cqmin] text-[6.5cqmin]" : "py-[2.2cqmin] text-[4.8cqmin]",
            )}
            initial={reduced ? false : { opacity: 0, x: -40, scale: first ? 1.15 : 1 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ ...(first ? spring.bouncy : spring.smooth), delay: at }}
          >
            <motion.span
              aria-hidden="true"
              className={cn(
                "absolute inset-y-0 left-0 origin-left rounded-[2.5cqmin]",
                first ? "bg-(--recap-ink)" : "bg-(--recap-ink)/12",
              )}
              // The winner's bar fills the row, so its inverted text always sits on it.
              style={{ width: first ? "100%" : `${((item.value ?? max) / max) * 100}%` }}
              initial={reduced ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.6, ease: ease.smooth, delay: at + 0.1 }}
            />
            <span
              className={cn(
                "relative flex min-w-0 flex-1 items-baseline gap-[3cqmin] font-bold",
                first && "text-(--recap-bg)",
              )}
            >
              <span aria-hidden="true" className="tabular-nums">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate tracking-tight">{item.label}</span>
              {(item.detail ?? item.value) !== undefined && (
                <span className="shrink-0 text-[0.75em] font-semibold tabular-nums">
                  {item.detail ?? item.value}
                </span>
              )}
            </span>
          </motion.li>
        );
      })}
    </ol>
  );
}

type RecapChartType = "bar" | "line" | "area" | "donut";

type RecapChartProps = Omit<React.ComponentProps<"div">, "children"> &
  Delayed & {
    /**
     * "bar" compares amounts, "line" and "area" show change over time, and "donut" shows
     * shares of a whole, best with six or fewer. Default "bar".
     */
    type?: RecapChartType;
    /** One point each, such as the twelve months. The biggest is picked out. */
    data: { label: string; value: number }[];
    /** Writes the values shown, and those read out. */
    formatValue?: (value: number) => string;
  };

type PlotProps = {
  data: { label: string; value: number }[];
  max: number;
  /** The index of the biggest value. */
  peak: number;
  formatValue: (value: number) => string;
  delay: number;
};

/** A chart that draws itself; then its biggest value lights up and is written out. */
function RecapChart({
  type = "bar",
  data,
  formatValue = String,
  delay = 0.8,
  className,
  ...props
}: RecapChartProps) {
  const values = data.map((item) => item.value);
  const max = Math.max(0, ...values) || 1;
  const peak = values.indexOf(Math.max(...values));
  const plot = { data, max, peak, formatValue, delay };
  return (
    <div
      data-slot="recap-chart"
      data-type={type}
      className={cn(type !== "donut" && "h-[65cqmin] pt-[9cqmin]", className)}
      {...props}
    >
      {type === "bar" && <BarPlot {...plot} />}
      {(type === "line" || type === "area") && <LinePlot {...plot} filled={type === "area"} />}
      {type === "donut" && <DonutPlot {...plot} />}
    </div>
  );
}

/** The biggest value, popping in over its bar or point. */
function PeakValue({
  delay,
  x = 0.5,
  children,
}: {
  delay: number;
  /** How far across the chart it is, from 0 to 1, so it never hangs over the edge. */
  x?: number;
  children: React.ReactNode;
}) {
  const { reduced } = useInternal();
  const shift = `${-x * 100}%`;
  return (
    <motion.span
      className="absolute bottom-full left-1/2 pb-[1cqmin] text-[6cqmin] leading-none font-black whitespace-nowrap"
      initial={reduced ? { x: shift } : { x: shift, y: 12, scale: 0, opacity: 0 }}
      animate={{ x: shift, y: 0, scale: 1, opacity: 1 }}
      transition={{ ...spring.bouncy, delay }}
    >
      {children}
    </motion.span>
  );
}

/** The first letter of a label, under its bar or point. */
function Initial({ label, peak }: { label: string; peak: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn("text-[3.4cqmin] leading-none", peak ? "font-black" : "opacity-75")}
    >
      {label.charAt(0)}
    </span>
  );
}

function BarPlot({ data, max, peak, formatValue, delay }: PlotProps) {
  const { reduced } = useInternal();
  const reveal = delay + data.length * 0.06 + 0.5;
  return (
    <ul className="flex h-full items-stretch gap-[1.4cqmin]">
      {data.map((item, index) => (
        <li key={item.label} className="flex min-w-0 flex-1 flex-col items-center gap-[1.5cqmin]">
          <span className="sr-only">{`${item.label}: ${formatValue(item.value)}`}</span>
          <span aria-hidden="true" className="relative flex w-full flex-1 items-end">
            <motion.span
              className="relative w-full origin-bottom overflow-hidden rounded-[1.4cqmin] bg-(--recap-ink)/25"
              style={{ height: `${(Math.max(0, item.value) / max) * 100}%` }}
              initial={reduced ? false : { scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ ...spring.smooth, delay: delay + index * 0.06 }}
            >
              {index === peak && (
                <motion.span
                  className="absolute inset-0 origin-bottom bg-(--recap-ink)"
                  initial={reduced ? false : { scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.45, ease: ease.smooth, delay: reveal }}
                />
              )}
            </motion.span>
            {index === peak && (
              <PeakValue delay={reveal + 0.2} x={(index + 0.5) / data.length}>
                {formatValue(item.value)}
              </PeakValue>
            )}
          </span>
          <Initial label={item.label} peak={index === peak} />
        </li>
      ))}
    </ul>
  );
}

const DRAW_TIME = 1.2;

/** A smooth line that draws from left to right, filled below for an area chart. */
function LinePlot({
  data,
  max,
  peak,
  formatValue,
  delay,
  filled,
}: PlotProps & { filled: boolean }) {
  const { reduced } = useInternal();
  const points = data.map((item, index) => ({
    x: ((index + 0.5) / data.length) * 100,
    y: 100 - (Math.max(0, item.value) / max) * 100,
  }));
  const first = points[0];
  const last = points.at(-1);
  const top = points[peak];
  // Each curve leaves and arrives level, so the line never swings past a real value.
  const line = points
    .map((point, index) => {
      const before = points[index - 1];
      if (!before) return `M${point.x} ${point.y}`;
      const middle = (before.x + point.x) / 2;
      return `C${middle} ${before.y} ${middle} ${point.y} ${point.x} ${point.y}`;
    })
    .join(" ");
  const reveal = delay + DRAW_TIME;
  return (
    <div className="flex h-full flex-col gap-[2.5cqmin]">
      <div aria-hidden="true" className="relative min-h-0 flex-1">
        <motion.div
          className="absolute inset-0"
          // Reaches past the box, so the thick line isn't cut at the top and bottom.
          initial={reduced ? false : { clipPath: "inset(-10% 100% -10% 0%)" }}
          animate={{ clipPath: "inset(-10% 0% -10% 0%)" }}
          transition={{ duration: DRAW_TIME, ease: ease.smooth, delay }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="size-full overflow-visible"
          >
            {filled && first && last && (
              <path
                d={`${line} L${last.x} 100 L${first.x} 100 Z`}
                fill="var(--recap-ink)"
                fillOpacity={0.25}
              />
            )}
            <path
              d={line}
              fill="none"
              stroke="var(--recap-ink)"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              style={{ strokeWidth: "1.8cqmin" }}
            />
          </svg>
        </motion.div>
        {top && (
          <span className="absolute size-0" style={{ left: `${top.x}%`, top: `${top.y}%` }}>
            <motion.span
              className="absolute -top-[2.5cqmin] -left-[2.5cqmin] size-[5cqmin] rounded-full border-[1.4cqmin] border-(--recap-ink) bg-(--recap-bg)"
              initial={reduced ? false : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ ...spring.bouncy, delay: reveal }}
            />
            <span className="absolute bottom-[2.5cqmin] left-0">
              <PeakValue delay={reveal + 0.15} x={top.x / 100}>
                {formatValue(data[peak]?.value ?? 0)}
              </PeakValue>
            </span>
          </span>
        )}
      </div>
      <ul className="flex">
        {data.map((item, index) => (
          <li key={item.label} className="flex min-w-0 flex-1 justify-center">
            <span className="sr-only">{`${item.label}: ${formatValue(item.value)}`}</span>
            <Initial label={item.label} peak={index === peak} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Slices swept round in turn, the biggest written in the middle, with a key beside or below. */
function DonutPlot({ data, peak, formatValue, delay }: PlotProps) {
  const { reduced } = useInternal();
  const total = data.reduce((sum, item) => sum + Math.max(0, item.value), 0) || 1;
  let end = 0;
  const slices = data.map((item, index) => {
    const share = Math.max(0, item.value) / total;
    const start = end;
    end += share;
    // The biggest is solid; the rest step down from it so neighbours stay apart.
    const step = data.length > 2 ? (index - (index > peak ? 1 : 0)) / (data.length - 2) : 0;
    return { ...item, share, start, opacity: index === peak ? 1 : 0.6 - step * 0.42 };
  });
  const top = data[peak];
  return (
    // The key goes below in a tall frame, and beside the ring where height is short.
    <div className="flex flex-col gap-[5cqmin] [@container_(min-aspect-ratio:3/4)]:flex-row [@container_(min-aspect-ratio:3/4)]:items-center">
      <div
        aria-hidden="true"
        // Sized in em, so the ring and the words in it shrink together.
        className="relative size-[5.4em] shrink-0 text-[10cqmin] [@container_(min-aspect-ratio:3/4)]:text-[7.6cqmin]"
      >
        <svg aria-hidden="true" viewBox="0 0 100 100" className="size-full -rotate-90">
          {slices.map((slice) => {
            // A sliver of space between slices, unless there's only one.
            const length = Math.max(0, slice.share - (slice.share < 1 ? 0.008 : 0));
            return (
              <motion.circle
                key={slice.label}
                cx={50}
                cy={50}
                r={41}
                fill="none"
                stroke="var(--recap-ink)"
                strokeOpacity={slice.opacity}
                strokeWidth={18}
                pathLength={1}
                strokeDashoffset={-slice.start}
                initial={reduced ? false : { strokeDasharray: "0 1" }}
                animate={{ strokeDasharray: `${length} 1` }}
                transition={{
                  duration: Math.max(0.15, slice.share * DRAW_TIME),
                  ease: "linear",
                  delay: delay + slice.start * DRAW_TIME,
                }}
              />
            );
          })}
        </svg>
        {top && (
          <motion.div
            className="absolute inset-0 m-auto flex size-[3.2em] flex-col items-center justify-center text-center"
            initial={reduced ? false : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ ...spring.bouncy, delay: delay + DRAW_TIME }}
          >
            <span className="text-[0.8em] leading-none font-black tracking-tighter">
              {formatValue(top.value)}
            </span>
            <span className="mt-[0.25em] text-[0.38em] leading-tight font-semibold">
              {top.label}
            </span>
          </motion.div>
        )}
      </div>
      <ul className="grid min-w-0 gap-[1.8cqmin] text-[4cqmin] leading-tight [@container_(min-aspect-ratio:3/4)]:flex-1">
        {slices.map((slice, index) => (
          <motion.li
            key={slice.label}
            className={cn(
              "flex items-center gap-[2cqmin]",
              index === peak ? "font-extrabold" : "font-medium",
            )}
            initial={reduced ? false : { opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...spring.smooth, delay: delay + slice.start * DRAW_TIME }}
          >
            <span
              aria-hidden="true"
              className="size-[3cqmin] shrink-0 rounded-full bg-(--recap-ink)"
              style={{ opacity: slice.opacity }}
            />
            <span className="min-w-0 flex-1 text-balance">{slice.label}</span>{" "}
            <span className="shrink-0 tabular-nums">{formatValue(slice.value)}</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

type RecapCardProps = Omit<React.ComponentProps<typeof motion.div>, "children" | "title"> &
  Delayed & {
    title: React.ReactNode;
    stats: { label: string; value: React.ReactNode }[];
    /** A line at the foot, such as the app's name. */
    footer?: React.ReactNode;
  };

/** The year on one card, to end on and to screenshot. It swings in, then sways. */
function RecapCard({ title, stats, footer, delay = 0.5, className, ...props }: RecapCardProps) {
  const { reduced, clock } = useInternal();
  const rotateY = useTransform(clock, (t) => Math.sin(t * 0.9) * 7);
  const rotateX = useTransform(clock, (t) => Math.cos(t * 0.7) * 4);
  return (
    <motion.div
      className="[perspective:200cqmin]"
      initial={reduced ? false : { opacity: 0, y: 160, rotate: -14 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ ...spring.smooth, stiffness: 140, damping: 17, delay }}
    >
      <motion.div
        data-slot="recap-card"
        style={{ rotateX, rotateY }}
        className={cn(
          "grid gap-[5cqmin] rounded-[5cqmin] bg-(--recap-ink) p-[6cqmin] text-(--recap-bg)",
          className,
        )}
        {...props}
      >
        <div className="text-[8cqmin] leading-none font-black tracking-tighter">{title}</div>
        <dl className="grid grid-cols-2 gap-x-[4cqmin] gap-y-[4cqmin]">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              className="flex min-w-0 flex-col-reverse justify-end"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...spring.smooth, delay: delay + 0.45 + index * 0.08 }}
            >
              <dt className="text-[3.5cqmin] font-medium">{stat.label}</dt>
              <dd className="text-[6cqmin] leading-tight font-extrabold tracking-tight text-balance">
                {stat.value}
              </dd>
            </motion.div>
          ))}
        </dl>
        {footer && (
          <div className="border-t border-current/20 pt-[4cqmin] text-[3.5cqmin] font-semibold">
            {footer}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

/** A row for your own controls, such as Share and Play again. Pressing them doesn't change slide. */
function RecapActions({ className, delay = 1.3, ...props }: RecapTextProps) {
  return (
    <Rise
      data-slot="recap-actions"
      delay={delay}
      className={cn("flex flex-wrap gap-2 pt-[2cqmin]", className)}
      {...props}
    />
  );
}

/** A solid button in the slide's own colours. */
function RecapButton({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      data-slot="recap-button"
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-full bg-(--recap-ink) px-5 text-sm font-semibold text-(--recap-bg) outline-none [&_svg]:size-4",
        "transition-[scale,opacity] duration-(--duration-fast) ease-(--ease-smooth) hover:opacity-90 active:scale-95 focus-visible:ring-2 focus-visible:ring-(--recap-ink) focus-visible:ring-offset-2 focus-visible:ring-offset-(--recap-bg)",
        className,
      )}
      {...props}
    />
  );
}

export {
  Recap,
  RecapActions,
  RecapButton,
  RecapCard,
  type RecapCardProps,
  RecapChart,
  type RecapChartProps,
  type RecapChartType,
  RecapEyebrow,
  RecapHeadline,
  type RecapHeadlineProps,
  RecapNumber,
  type RecapNumberProps,
  type RecapPattern,
  type RecapProps,
  RecapRanking,
  type RecapRankingItem,
  type RecapRankingProps,
  RecapSlide,
  type RecapSlideProps,
  RecapText,
  type RecapTone,
  type RecapTransition,
  useRecap,
};
