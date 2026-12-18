"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A round button in the corner that opens into a few more.
 *
 *   <SpeedDial
 *     label="Create"
 *     className="fixed right-6 bottom-6"
 *     actions={[
 *       { label: "New note", icon: <StickyNote />, onSelect: addNote },
 *       { label: "Upload", icon: <Upload />, onSelect: upload },
 *     ]}
 *   />
 *
 * Say which `corner` it's in, and the actions open away from it: in a line with their names
 * next to them, or with `shape="arc"` in a quarter circle, with the names on hover. Three to
 * six work best.
 *
 * It's a menu: the arrow keys move to whichever action is that way, Home and End go to the
 * first and last, and Escape closes it. So does clicking anywhere else.
 */

type SpeedDialAction = {
  label: string;
  icon: React.ReactNode;
  onSelect?: () => void;
  /** Makes it a link. */
  href?: string;
  disabled?: boolean;
};

type Corner = "bottom-right" | "bottom-left" | "top-right" | "top-left";
type Point = { x: number; y: number };

const ITEM = 44;
const GAP = 12;
const TRIGGER = 56;

/** Where each action goes, from the middle of the button. */
function place(count: number, shape: "line" | "arc", corner: Corner): Point[] {
  const up = corner.startsWith("bottom") ? -1 : 1;
  const inwards = corner.endsWith("right") ? -1 : 1;
  const first = TRIGGER / 2 + GAP + ITEM / 2;
  return Array.from({ length: count }, (_, index) => {
    if (shape === "line" || count === 1) {
      return { x: 0, y: up * (first + index * (ITEM + GAP)) };
    }
    const radius = Math.max(first + 16, ((count - 1) * (ITEM + GAP)) / (Math.PI / 2));
    const angle = (index / (count - 1)) * (Math.PI / 2);
    return {
      x: Math.round(inwards * Math.sin(angle) * radius),
      y: Math.round(up * Math.cos(angle) * radius),
    };
  });
}

const ways: Record<string, Point> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

/** The nearest one that way, or -1. */
function nearest(points: Point[], from: Point, way: Point) {
  let best = -1;
  let least = Number.POSITIVE_INFINITY;
  for (const [index, point] of points.entries()) {
    const x = point.x - from.x;
    const y = point.y - from.y;
    const length = Math.hypot(x, y);
    const along = x * way.x + y * way.y;
    // Within about 70° of straight on.
    if (length === 0 || along < length * 0.34 || length >= least) continue;
    best = index;
    least = length;
  }
  return best;
}

type SpeedDialProps = Omit<React.ComponentProps<"div">, "children"> & {
  actions: SpeedDialAction[];
  /** What the button is for, such as "Create". */
  label: string;
  /** The corner of the screen it's in. Default "bottom-right". */
  corner?: Corner;
  shape?: "line" | "arc";
  /** The button's icon, which turns into a cross. Default a plus. */
  icon?: React.ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

function SpeedDial({
  actions,
  label,
  corner = "bottom-right",
  shape = "line",
  icon,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  ...props
}: SpeedDialProps) {
  const id = React.useId();
  const reduced = useReducedMotionConfig();
  const root = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const items = React.useRef<(HTMLElement | null)[]>([]);
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const points = place(actions.length, shape, corner);
  const right = corner.endsWith("right");

  const setOpen = React.useCallback(
    (next: boolean) => {
      setUncontrolled(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  React.useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, setOpen]);

  /** Opened from the keyboard, so the first action should have the focus. */
  const byKey = React.useRef(false);
  React.useEffect(() => {
    if (open && byKey.current) items.current.find((item) => item !== null)?.focus();
    byKey.current = false;
  }, [open]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      // Not the dialog it may be in as well.
      event.stopPropagation();
      close();
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
      // The actions are about to go, so go on from the button.
      trigger.current?.focus();
      return;
    }
    const at = items.current.indexOf(document.activeElement as HTMLElement);
    const way = ways[event.key];
    const to =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? actions.length - 1
          : way
            ? nearest(points, points[at] ?? { x: 0, y: 0 }, way)
            : null;
    if (to === null) return;
    event.preventDefault();
    items.current[to]?.focus();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the keys are for the button and the menu in it
    <div
      ref={root}
      data-slot="speed-dial"
      data-open={open || undefined}
      onKeyDown={onKeyDown}
      className={cn("relative z-30 size-14 shrink-0", className)}
      {...props}
    >
      <TooltipProvider delayDuration={150}>
        <div id={id} role="menu" aria-label={label} aria-hidden={!open || undefined}>
          <AnimatePresence>
            {open &&
              actions.map((action, index) => {
                const point = points[index] ?? { x: 0, y: 0 };
                const late = index * 0.035;
                return (
                  <motion.div
                    key={action.label}
                    role="none"
                    initial={
                      reduced ? { ...point, opacity: 0 } : { x: 0, y: 0, opacity: 0, scale: 0.3 }
                    }
                    animate={{
                      ...point,
                      opacity: 1,
                      scale: 1,
                      transition: {
                        ...spring.smooth,
                        stiffness: 420,
                        damping: 26,
                        delay: reduced ? 0 : late,
                      },
                    }}
                    exit={{
                      ...(reduced ? {} : { x: 0, y: 0, scale: 0.3 }),
                      opacity: 0,
                      transition: {
                        duration: duration.base,
                        ease: ease.smooth,
                        // The furthest one leaves first.
                        delay: reduced ? 0 : (actions.length - 1 - index) * 0.02,
                      },
                    }}
                    className="absolute top-1.5 left-1.5"
                  >
                    <ActionButton
                      ref={(node) => {
                        items.current[index] = node;
                      }}
                      action={action}
                      named={shape === "line"}
                      side={right ? "left" : "right"}
                      onDone={close}
                    />
                  </motion.div>
                );
              })}
          </AnimatePresence>
        </div>
      </TooltipProvider>
      <button
        ref={trigger}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        onClick={(event) => {
          // A press of Enter or Space counts no clicks.
          byKey.current = event.detail === 0;
          setOpen(!open);
        }}
        className={cn(
          "relative flex size-14 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg outline-none [&_svg]:size-6",
          "[transition:scale_var(--duration-slow)_var(--ease-spring),box-shadow_var(--duration-base),background-color_var(--duration-fast)]",
          "hover:bg-primary/90 hover:shadow-xl active:scale-92 motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
      >
        {icon && (
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{
              opacity: open ? 0 : 1,
              rotate: open && !reduced ? 90 : 0,
              scale: open ? 0.5 : 1,
            }}
            transition={spring.snappy}
            className="absolute flex"
          >
            {icon}
          </motion.span>
        )}
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          initial={false}
          // Turned by an eighth, a plus is a cross.
          animate={{
            rotate: open ? 45 : icon ? -45 : 0,
            opacity: open || !icon ? 1 : 0,
            scale: open || !icon ? 1 : 0.5,
          }}
          transition={reduced ? { duration: 0 } : spring.snappy}
        >
          <path d="M12 5v14M5 12h14" />
        </motion.svg>
      </button>
    </div>
  );
}

type ActionButtonProps = {
  ref: React.Ref<HTMLElement>;
  action: SpeedDialAction;
  /** Its name is next to it, rather than on hover. */
  named: boolean;
  side: "left" | "right";
  onDone: () => void;
};

function ActionButton({ ref, action, named, side, onDone }: ActionButtonProps) {
  const { label, icon, onSelect, href, disabled } = action;
  const shared = {
    role: "menuitem",
    tabIndex: -1,
    "aria-label": label,
    "aria-disabled": disabled || undefined,
    onClick: (event: React.MouseEvent) => {
      if (disabled) {
        event.preventDefault();
        return;
      }
      onDone();
      onSelect?.();
    },
    className: cn(
      "group/action relative flex size-11 cursor-pointer items-center justify-center rounded-full border bg-surface text-surface-foreground shadow-md outline-none [&_svg]:size-5",
      "[transition:scale_var(--duration-slow)_var(--ease-spring),background-color_var(--duration-fast)]",
      "hover:bg-accent active:scale-90 motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
    ),
  };
  const inside = (
    <>
      {icon}
      {named && (
        // Part of the button, so pressing the name works too.
        <span
          aria-hidden="true"
          className={cn(
            "absolute rounded-md border bg-surface px-2.5 py-1 text-sm font-medium whitespace-nowrap shadow-sm transition-colors duration-(--duration-fast) group-hover/action:bg-accent",
            side === "left" ? "right-full mr-3" : "left-full ml-3",
          )}
        >
          {label}
        </span>
      )}
    </>
  );
  const button = href ? (
    <a ref={ref as React.Ref<HTMLAnchorElement>} href={href} {...shared}>
      {inside}
    </a>
  ) : (
    <button ref={ref as React.Ref<HTMLButtonElement>} type="button" {...shared}>
      {inside}
    </button>
  );
  if (named) return button;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  );
}

export { SpeedDial, type SpeedDialAction, type SpeedDialProps };
