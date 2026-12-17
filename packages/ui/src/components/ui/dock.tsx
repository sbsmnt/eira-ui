"use client";

import {
  AnimatePresence,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotionConfig,
  useSpring,
  useTransform,
} from "motion/react";
import * as React from "react";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A bar of icon buttons that swell as the pointer passes over them.
 *
 *   <Dock label="Apps">
 *     <DockItem label="Mail" onClick={openMail} active><Mail /></DockItem>
 *     <DockItem label="Docs" href="/docs"><FileText /></DockItem>
 *   </Dock>
 *
 * The item under the pointer grows most and its neighbours a little, with a spring, so the
 * bar ripples as you sweep across it. Each item's label floats above it on hover or focus.
 * It's a toolbar: Tab reaches it once, the arrow keys move between items (Home and End jump
 * to the ends), and the focused item swells like a hovered one. `active` marks an item with a
 * dot, such as an open app, and tells screen readers it's current. With reduced motion nothing
 * grows.
 */

type DockContextValue = {
  /** The pointer's position along the bar, or Infinity when it's away. */
  pointer: MotionValue<number>;
  vertical: boolean;
  size: number;
  magnification: number;
  distance: number;
  reduced: boolean;
  /** The item Tab lands on: the last one focused, or the first. */
  current: HTMLElement | null;
  setCurrent: (item: HTMLElement) => void;
};

const DockContext = React.createContext<DockContextValue | null>(null);

type DockProps = Omit<React.ComponentProps<"div">, "children"> & {
  children: React.ReactNode;
  /** Names the toolbar for screen readers. */
  label: string;
  orientation?: "horizontal" | "vertical";
  /** Item size at rest, in pixels. Default 44. */
  size?: number;
  /** Size of the item under the pointer, in pixels. Default 68. */
  magnification?: number;
  /** How far from the pointer items still grow, in pixels. Default 140. */
  distance?: number;
};

function Dock({
  children,
  label,
  orientation = "horizontal",
  size = 44,
  magnification = 68,
  distance = 140,
  className,
  onPointerMove,
  onPointerLeave,
  onKeyDown,
  ...props
}: DockProps) {
  const reduced = Boolean(useReducedMotionConfig());
  const vertical = orientation === "vertical";
  const pointer = useMotionValue(Number.POSITIVE_INFINITY);
  const bar = React.useRef<HTMLDivElement>(null);
  const [current, setCurrent] = React.useState<HTMLElement | null>(null);

  const items = () => [
    ...(bar.current?.querySelectorAll<HTMLElement>("[data-slot=dock-item]:not([data-disabled])") ??
      []),
  ];

  return (
    <DockContext.Provider
      value={{
        pointer,
        vertical,
        size,
        magnification,
        distance,
        reduced,
        current,
        setCurrent,
      }}
    >
      <div
        ref={bar}
        role="toolbar"
        aria-label={label}
        aria-orientation={orientation}
        data-slot="dock"
        onPointerMove={(event) => {
          onPointerMove?.(event);
          if (event.pointerType !== "touch") pointer.set(vertical ? event.clientY : event.clientX);
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          pointer.set(Number.POSITIVE_INFINITY);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          const all = items();
          const at = all.indexOf(document.activeElement as HTMLElement);
          if (at === -1) return;
          const back = vertical ? "ArrowUp" : "ArrowLeft";
          const forward = vertical ? "ArrowDown" : "ArrowRight";
          const next =
            event.key === back
              ? (at - 1 + all.length) % all.length
              : event.key === forward
                ? (at + 1) % all.length
                : event.key === "Home"
                  ? 0
                  : event.key === "End"
                    ? all.length - 1
                    : -1;
          if (next === -1) return;
          event.preventDefault();
          all[next]?.focus();
        }}
        className={cn(
          "flex w-max items-end gap-2 rounded-2xl border bg-surface/80 p-2 shadow-lg backdrop-blur-md",
          vertical && "flex-col items-start",
          className,
        )}
        style={vertical ? { width: size + 18 } : { height: size + 18 }}
        {...props}
      >
        {children}
      </div>
    </DockContext.Provider>
  );
}

type DockItemProps = {
  /** Shown above the item, and its name for screen readers. */
  label: string;
  /** The icon. */
  children: React.ReactNode;
  /** Shows a dot under it, such as for an open app. */
  active?: boolean;
  /** Makes it a link. */
  href?: string;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  disabled?: boolean;
  className?: string;
};

function DockItem({ label, children, active, href, onClick, disabled, className }: DockItemProps) {
  const dock = React.useContext(DockContext);
  if (!dock) throw new Error("DockItem must be used inside a Dock");
  const { pointer, vertical, size, magnification, distance, reduced, current, setCurrent } = dock;

  const ref = React.useRef<HTMLElement>(null);
  // The pointer's distance from this item's centre, measured on every move.
  const away = useTransform(pointer, (at) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || !Number.isFinite(at)) return distance;
    return at - (vertical ? rect.top + rect.height / 2 : rect.left + rect.width / 2);
  });
  const target = useTransform(away, [-distance, 0, distance], [size, magnification, size], {
    clamp: true,
  });
  const grown = useSpring(target, { stiffness: 320, damping: 24, mass: 0.6 });
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const sized = reduced ? size : grown;

  // Only the first item is reachable by Tab until the arrow keys move along.
  const [first, setFirst] = React.useState(false);
  React.useLayoutEffect(() => {
    const element = ref.current;
    const bar = element?.closest("[data-slot=dock]");
    const firstItem = bar?.querySelector("[data-slot=dock-item]:not([data-disabled])");
    setFirst(firstItem === element);
  }, []);

  const shared = {
    "aria-label": label,
    "data-slot": "dock-item",
    "data-disabled": disabled || undefined,
    tabIndex: (current ? current === ref.current : first) ? 0 : -1,
    onPointerEnter: () => setHovered(true),
    onPointerLeave: () => setHovered(false),
    // Focus moves the swell here too, so the keyboard gets the same ripple.
    onFocus: () => {
      setFocused(true);
      if (ref.current) setCurrent(ref.current);
      const rect = ref.current?.getBoundingClientRect();
      if (rect && !hovered)
        pointer.set(vertical ? rect.top + rect.height / 2 : rect.left + rect.width / 2);
    },
    onBlur: () => {
      setFocused(false);
      if (!hovered) pointer.set(Number.POSITIVE_INFINITY);
    },
    className: cn(
      "relative grid shrink-0 cursor-pointer place-items-center rounded-xl bg-muted text-foreground outline-none",
      "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      "[&_svg]:pointer-events-none [&_svg]:size-[45%]",
      disabled && "cursor-not-allowed opacity-50",
      className,
    ),
    style: { width: sized, height: sized },
  };

  const showLabel = (hovered || focused) && !disabled;
  const content = (
    <>
      {children}
      <AnimatePresence>
        {showLabel && (
          <motion.span
            aria-hidden="true"
            className={cn(
              // Styled like Tooltip: solid and high-contrast over any wallpaper.
              "pointer-events-none absolute rounded-md bg-foreground px-2 py-0.5 text-xs font-medium whitespace-nowrap text-background shadow-md",
              vertical ? "left-full ml-3" : "bottom-full mb-2",
            )}
            initial={{ opacity: 0, [vertical ? "x" : "y"]: reduced ? 0 : 4 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, transition: { duration: duration.fast } }}
            transition={{ duration: duration.base, ease: ease.smooth }}
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
      {active && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute size-1 rounded-full bg-foreground/70",
            vertical ? "-left-1.5" : "-bottom-1.5",
          )}
        />
      )}
    </>
  );

  if (href && !disabled) {
    return (
      <motion.a
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={href}
        onClick={onClick}
        aria-current={active ? "page" : undefined}
        {...shared}
      >
        {content}
      </motion.a>
    );
  }
  return (
    <motion.button
      ref={ref as React.Ref<HTMLButtonElement>}
      type="button"
      onClick={disabled ? undefined : onClick}
      aria-disabled={disabled || undefined}
      aria-current={active || undefined}
      {...shared}
    >
      {content}
    </motion.button>
  );
}

export type { DockItemProps, DockProps };
export { Dock, DockItem };
