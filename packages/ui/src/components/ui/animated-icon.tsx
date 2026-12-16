"use client";

import {
  type MotionStyle,
  motion,
  type SVGMotionProps,
  type TargetAndTransition,
  type Transition,
  useMotionValue,
  useReducedMotionConfig,
} from "motion/react";
import * as React from "react";
import { ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The core of Eira's animated icons: Lucide's shapes, with Motion animations per part.
 *
 * Every icon is made with createAnimatedIcon and IconPart, and plays its animation when the
 * button, link or menu item around it is hovered or focused with the keyboard (or the icon
 * itself, when nothing around it is interactive):
 *
 *   import { Bell } from "@/components/ui/icons/bell";
 *   <Button><Bell /> Notifications</Button>
 *   <Bell animation="ring" loop />
 *   <Bell animateOn="view" />
 *   <Bell animate={hasUnread} />
 *
 * Each icon has a "default" animation, often a few named ones, and "draw", which draws its
 * strokes. Icons stay still under reduced motion.
 */

export type IconAnimationOptions = { loop: boolean };

/** A Motion target for one part of an icon, or a function of the loop option that returns one. */
export type IconMotion =
  | TargetAndTransition
  | ((options: IconAnimationOptions) => TargetAndTransition);

/** Transition options that repeat an animation while `loop` is on. */
export function repeatWhen(loop: boolean, repeatDelay = 0.5) {
  return loop ? { repeat: Number.POSITIVE_INFINITY, repeatType: "loop" as const, repeatDelay } : {};
}

/** A keyframe animation's transition: `duration` seconds, repeating while `loop` is on. */
export function play(
  loop: boolean,
  duration: number,
  options: Transition = {},
  repeatDelay = 0.5,
): Transition {
  return { duration, ease: "easeInOut", ...options, ...repeatWhen(loop, repeatDelay) };
}

/** Timing options shared by the motion presets below. */
export type IconMotionTiming = {
  /** Seconds one play takes. */
  duration?: number;
  /** Seconds to wait before playing, for parts that move in turn. */
  delay?: number;
  /** Seconds between repeats while `loop` is on. */
  repeatDelay?: number;
};

type Values = Record<string, number[]>;

function keyframes(
  values: Values,
  { duration = 0.5, delay = 0, repeatDelay = 0.5 }: IconMotionTiming,
  options: Transition = {},
): IconMotion {
  return ({ loop }) => ({
    ...values,
    transition: play(loop, duration, { delay, ...options }, repeatDelay),
  });
}

/**
 * Motion presets for icon parts. Each returns an IconMotion for IconPart's `motions`, so the
 * same few, consistent movements run through the whole icon set:
 *
 *   <IconPart motions={{ default: nudge({ x: 2 }), out: out({ x: 6 }) }} />
 */

/** Moves (or tilts) a little and comes back. */
export function nudge({
  x = 0,
  y = 0,
  rotate = 0,
  ...timing
}: IconMotionTiming & { x?: number; y?: number; rotate?: number }): IconMotion {
  const values: Values = {};
  if (x) values.x = [0, x, 0];
  if (y) values.y = [0, y, 0];
  if (rotate) values.rotate = [0, rotate, 0];
  return keyframes(values, timing);
}

/** Moves, turns or scales to a new resting place and holds it while playing, with a spring. */
export function shift({
  x,
  y,
  rotate,
  scale,
  delay = 0,
}: {
  x?: number;
  y?: number;
  rotate?: number;
  scale?: number;
  delay?: number;
}): IconMotion {
  const target: Record<string, number> = {};
  if (x !== undefined) target.x = x;
  if (y !== undefined) target.y = y;
  if (rotate !== undefined) target.rotate = rotate;
  if (scale !== undefined) target.scale = scale;
  return ({ loop }) => {
    if (!loop) return { ...target, transition: { ...spring.bouncy, delay } };
    // Looping, it goes there and back.
    const values: Values = {};
    for (const [key, value] of Object.entries(target))
      values[key] = [identity[key] ?? 0, value, identity[key] ?? 0];
    return { ...values, transition: play(true, 0.8, { delay }) };
  };
}

/** Leaves in a direction and comes back from the other side. */
export function out({
  x = 0,
  y = 0,
  ...timing
}: IconMotionTiming & { x?: number; y?: number }): IconMotion {
  const values: Values = { opacity: [1, 0, 0, 1] };
  if (x) values.x = [0, x, -x, 0];
  if (y) values.y = [0, y, -y, 0];
  return keyframes(values, { duration: 0.7, ...timing }, { times: [0, 0.45, 0.55, 1] });
}

/** Turns all the way round. Looping, it spins steadily. */
export function spin({
  turns = 1,
  duration = 0.8,
  delay = 0,
  repeatDelay = 0,
}: IconMotionTiming & { turns?: number } = {}): IconMotion {
  return ({ loop }) => ({
    rotate: [0, 360 * turns],
    transition: play(loop, duration, loop ? { ease: "linear", delay } : { delay }, repeatDelay),
  });
}

/** Swings like a pendulum, settling a little with each swing. Set the pivot with `pivot`. */
export function swing({ angle = 14, ...timing }: IconMotionTiming & { angle?: number } = {}) {
  const a = angle;
  return keyframes(
    { rotate: [0, -a, a * 0.8, -a * 0.5, a * 0.25, 0] },
    { duration: 0.8, ...timing },
  );
}

/** Rocks quickly from side to side. */
export function wiggle({ angle = 10, ...timing }: IconMotionTiming & { angle?: number } = {}) {
  return keyframes({ rotate: [0, -angle, angle, -angle, angle, 0] }, { duration: 0.5, ...timing });
}

/** Shakes sideways (or up and down). */
export function shake({
  x = 1.5,
  y = 0,
  ...timing
}: IconMotionTiming & { x?: number; y?: number } = {}): IconMotion {
  const values: Values = {};
  if (x) values.x = [0, -x, x, -x, x, 0];
  if (y) values.y = [0, -y, y, -y, y, 0];
  return keyframes(values, { duration: 0.5, ...timing });
}

/** Grows (or shrinks, below 1) and comes back. */
export function pop({ scale = 1.2, ...timing }: IconMotionTiming & { scale?: number } = {}) {
  return keyframes({ scale: [1, scale, 1] }, { duration: 0.4, ...timing });
}

/** Beats twice, like a heart. */
export function beat({ scale = 1.18, ...timing }: IconMotionTiming & { scale?: number } = {}) {
  const s = scale;
  return keyframes({ scale: [1, s, 1, 1 + (s - 1) * 0.6, 1] }, { duration: 0.8, ...timing });
}

/** Jumps and lands with a small second bounce. Negative y is up. */
export function bounce({ y = -2, ...timing }: IconMotionTiming & { y?: number } = {}) {
  return keyframes({ y: [0, y, 0, y * 0.35, 0] }, { duration: 0.6, ...timing });
}

/** Grows from nothing along its height, like a bar on a chart. Pivot it on its base. */
export function rise(timing: IconMotionTiming = {}) {
  return keyframes({ scaleY: [0, 1] }, { duration: 0.5, ...timing }, { ease: ease.smooth });
}

/** Squeezes shut and opens again, like an eye. */
export function blink(timing: IconMotionTiming = {}) {
  return keyframes({ scaleY: [1, 0.1, 1] }, { duration: 0.35, ...timing });
}

/** Flickers twice. */
export function flash(timing: IconMotionTiming = {}) {
  return keyframes({ opacity: [1, 0.25, 1, 0.25, 1] }, { duration: 0.7, ...timing });
}

/** Fades out and back in. */
export function fade(timing: IconMotionTiming = {}) {
  return keyframes({ opacity: [1, 0.2, 1] }, { duration: 0.6, ...timing });
}

/** Squashes down and springs back up. */
export function squash({ amount = 0.15, ...timing }: IconMotionTiming & { amount?: number } = {}) {
  const a = amount;
  return keyframes(
    { scaleY: [1, 1 - a, 1 + a / 2, 1], scaleX: [1, 1 + a / 2, 1 - a / 4, 1] },
    { duration: 0.5, ...timing },
  );
}

/** Flips over and back, as if turning on an axis. */
export function flip({ axis = "x", ...timing }: IconMotionTiming & { axis?: "x" | "y" } = {}) {
  return keyframes(
    { [axis === "x" ? "scaleX" : "scaleY"]: [1, -1, 1] },
    { duration: 0.6, ...timing },
  );
}

/** Traces the stroke from its start, like "draw" for a single part. Only for shapes, not groups. */
export function trace({
  duration = 0.6,
  delay = 0,
  repeatDelay = 0.8,
}: IconMotionTiming = {}): IconMotion {
  return ({ loop }) => ({
    pathLength: [0, 1],
    opacity: [0, 1],
    transition: {
      duration,
      ease: ease.smooth,
      delay,
      opacity: { duration: 0.12, delay },
      ...repeatWhen(loop, repeatDelay),
    },
  });
}

/**
 * Pivots a part's movement on a point of the icon's 24×24 grid, rather than on the part's own
 * centre: a clock hand on the clock's centre, a lid on its hinge.
 */
export function pivot(x: number, y: number): MotionStyle {
  return { transformBox: "view-box", originX: x / 24, originY: y / 24 };
}

const IconContext = React.createContext<IconAnimationOptions>({ loop: false });

/** Resting values for every property an animation may touch. */
const identity: Record<string, number> = {
  x: 0,
  y: 0,
  rotate: 0,
  scale: 1,
  scaleX: 1,
  scaleY: 1,
  opacity: 1,
  pathLength: 1,
  fillOpacity: 0,
};

const shapes = { path: motion.path, circle: motion.circle, g: motion.g };

type IconPartProps = {
  /** The SVG element to render. Defaults to path. */
  as?: keyof typeof shapes;
  /** Animations of this part, by name. Parts without an entry for a name stay still. */
  motions?: Record<string, IconMotion>;
  /** Resting values that differ from the defaults (for example a fill that fades in). */
  rest?: Record<string, number>;
  /** Position in the "draw" animation: parts draw one after another, by order. */
  order?: number;
  d?: string;
  cx?: number;
  cy?: number;
  r?: number;
  fill?: string;
  style?: MotionStyle;
  children?: React.ReactNode;
};

/** One animated part of an icon: a path, a circle, or a group of parts that move together. */
export function IconPart({
  as = "path",
  motions = {},
  rest,
  order = 0,
  style,
  ...props
}: IconPartProps) {
  const options = React.useContext(IconContext);
  // Read so a part that spun round returns by the short way, not by unwinding every turn.
  const rotate = useMotionValue(0);
  const resolved: Record<string, TargetAndTransition> = {};
  for (const [name, target] of Object.entries(motions)) {
    resolved[name] = typeof target === "function" ? target(options) : target;
  }
  if (as !== "g") {
    resolved.draw = {
      pathLength: [0, 1],
      opacity: [0, 1],
      transition: {
        duration: 0.6,
        ease: ease.smooth,
        delay: order * 0.12,
        opacity: { duration: 0.12, delay: order * 0.12 },
        ...repeatWhen(options.loop, 0.8),
      },
    };
  }

  // Back to rest: every property any animation touches returns to its resting value.
  const restTarget: Record<string, number> = {};
  for (const target of Object.values(resolved)) {
    for (const key of Object.keys(target)) {
      const value = rest?.[key] ?? identity[key];
      if (value !== undefined) restTarget[key] = value;
    }
  }
  const variants = { rest: { ...restTarget, transition: spring.snappy }, ...resolved };

  const Shape = shapes[as];
  return (
    <Shape
      variants={variants}
      style={{ rotate, ...style }}
      onAnimationStart={(definition) => {
        if (definition !== "rest") return;
        const angle = rotate.get();
        const shortest = ((((angle + 180) % 360) + 360) % 360) - 180;
        if (shortest !== angle) rotate.jump(shortest);
      }}
      {...props}
    />
  );
}

const INTERACTIVE =
  'a[href], button, summary, [role="button"], [role="link"], [role="menuitem"], [role="tab"], [role="option"]';

export type AnimateOn = "hover" | "tap" | "view" | "none";

function safeMatches(element: Element, selector: string) {
  try {
    return element.matches(selector);
  } catch {
    return false;
  }
}

/** Whether the icon should be animating, from its trigger. */
function useTrigger(ref: React.RefObject<SVGSVGElement | null>, animateOn: AnimateOn) {
  const [active, setActive] = React.useState(false);

  React.useEffect(() => {
    const svg = ref.current;
    if (!svg || animateOn === "none") return;

    if (animateOn === "view") {
      if (typeof IntersectionObserver === "undefined") return;
      const observer = new IntersectionObserver(
        ([entry]) => setActive(Boolean(entry?.isIntersecting)),
        { threshold: 0.75 },
      );
      observer.observe(svg);
      return () => observer.disconnect();
    }

    // The interactive element around the icon triggers it, so hovering a whole button
    // animates its icon. A standalone icon triggers itself.
    const target: Element = svg.parentElement?.closest(INTERACTIVE) ?? svg;
    const enabled = () => !safeMatches(target, ':disabled, [aria-disabled="true"]');
    const start = () => enabled() && setActive(true);
    const stop = () => setActive(false);

    const listeners: [string, (event: Event) => void][] =
      animateOn === "hover"
        ? [
            ["pointerenter", (event) => (event as PointerEvent).pointerType !== "touch" && start()],
            ["pointerleave", stop],
            ["focusin", () => safeMatches(target, ":focus-visible") && start()],
            ["focusout", stop],
          ]
        : [
            ["pointerdown", start],
            ["pointerup", stop],
            ["pointerleave", stop],
            ["pointercancel", stop],
            [
              "keydown",
              (event) => ["Enter", " "].includes((event as KeyboardEvent).key) && start(),
            ],
            ["keyup", stop],
            ["blur", stop],
          ];

    for (const [type, listener] of listeners) target.addEventListener(type, listener);
    return () => {
      for (const [type, listener] of listeners) target.removeEventListener(type, listener);
      setActive(false);
    };
  }, [ref, animateOn]);

  return active;
}

export type AnimatedIconProps = Omit<
  React.SVGProps<SVGSVGElement>,
  | "ref"
  | "values"
  | "onAnimationStart"
  | "onDrag"
  | "onDragStart"
  | "onDragEnd"
  | "animate"
  | "style"
> & {
  ref?: React.Ref<SVGSVGElement>;
  style?: MotionStyle;
  /** Which animation to play. Defaults to "default"; every icon also has "draw". */
  animation?: string;
  /**
   * What plays it: "hover" (the default) uses the hover or keyboard focus of the interactive
   * element around the icon, or of the icon itself; "tap" plays while pressed; "view" plays
   * when it scrolls into view; "none" leaves it to `animate`.
   */
  animateOn?: AnimateOn;
  /** Plays the animation while true, whatever the trigger. */
  animate?: boolean;
  /** Repeats the animation for as long as it plays. */
  loop?: boolean;
  /** Width and height. Defaults to 24, like Lucide. */
  size?: number | string;
  strokeWidth?: number | string;
};

export type AnimatedIcon = ((props: AnimatedIconProps) => React.JSX.Element) & {
  displayName: string;
  /** The icon's animation names, "draw" included. */
  animations: readonly string[];
};

function assignRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }
  };
}

/**
 * Makes an animated icon from Lucide-style parts. `animations` lists the icon's own animation
 * names; the first is played by default (pass "default" first).
 */
export function createAnimatedIcon(
  name: string,
  animations: readonly string[],
  Parts: () => React.ReactNode,
): AnimatedIcon {
  function Icon({
    ref,
    animation = "default",
    animateOn = "hover",
    animate,
    loop = false,
    size = 24,
    strokeWidth = 2,
    className,
    ...props
  }: AnimatedIconProps) {
    const innerRef = React.useRef<SVGSVGElement | null>(null);
    const triggered = useTrigger(innerRef, animate === undefined ? animateOn : "none");
    const reducedMotion = useReducedMotionConfig();
    const playing = (animate ?? triggered) && !reducedMotion;
    const options = React.useMemo(() => ({ loop }), [loop]);
    const labelled = props["aria-label"] !== undefined || props["aria-labelledby"] !== undefined;

    return (
      <IconContext.Provider value={options}>
        <motion.svg
          ref={assignRefs(innerRef, ref)}
          xmlns="http://www.w3.org/2000/svg"
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          overflow="visible"
          aria-hidden={labelled ? undefined : true}
          role={labelled ? "img" : undefined}
          data-slot="animated-icon"
          data-state={playing ? "animating" : "idle"}
          data-animation={animation}
          className={cn("eira-icon", `eira-icon-${name}`, className)}
          initial={false}
          animate={playing ? animation : "rest"}
          // React's SVG attribute types and Motion's differ on a few rare attributes (fx, values).
          {...(props as unknown as SVGMotionProps<SVGSVGElement>)}
        >
          {/* Catches the pointer between strokes, so a standalone icon reacts to hover. */}
          <rect width="24" height="24" fill="transparent" stroke="none" />
          <Parts />
        </motion.svg>
      </IconContext.Provider>
    );
  }

  const component = Icon as AnimatedIcon;
  component.displayName = name
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
  component.animations = [...animations, "draw"];
  return component;
}
