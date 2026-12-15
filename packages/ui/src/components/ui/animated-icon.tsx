"use client";

import {
  type MotionStyle,
  motion,
  type SVGMotionProps,
  type TargetAndTransition,
  type Transition,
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
export function IconPart({ as = "path", motions = {}, rest, order = 0, ...props }: IconPartProps) {
  const options = React.useContext(IconContext);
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
  return <Shape variants={variants} {...props} />;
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
