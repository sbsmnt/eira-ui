"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AnimatePresence,
  motion,
  type PanInfo,
  useDragControls,
  useMotionValue,
  useMotionValueEvent,
} from "motion/react";
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A panel that slides in from an edge of the screen. Drag it back towards its edge to close
 * it: a short, quick flick or a drag past a third of the way does it, anything less springs
 * back. The backdrop fades as you drag. Escape, a click outside and DrawerClose work too.
 *
 *   <Drawer side="bottom">
 *     <DrawerTrigger asChild><Button>Filters</Button></DrawerTrigger>
 *     <DrawerContent>
 *       <DrawerHeader><DrawerTitle>Filters</DrawerTitle></DrawerHeader>
 *       <DrawerBody>…</DrawerBody>
 *       <DrawerFooter>…</DrawerFooter>
 *     </DrawerContent>
 *   </Drawer>
 *
 * Dragging starts anywhere on the panel except on controls, links, and content that scrolls.
 */

type DrawerSide = "top" | "right" | "bottom" | "left";

type DrawerState = {
  open: boolean;
  side: DrawerSide;
  setOpen: (open: boolean) => void;
};

const DrawerContext = React.createContext<DrawerState>({
  open: false,
  side: "bottom",
  setOpen: () => {},
});

type DrawerProps = React.ComponentProps<typeof DialogPrimitive.Root> & {
  /** The edge it slides in from. */
  side?: DrawerSide;
};

function Drawer({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = "bottom",
  ...props
}: DrawerProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  return (
    <DrawerContext.Provider value={{ open, side, setOpen }}>
      <DialogPrimitive.Root open={open} onOpenChange={setOpen} {...props} />
    </DrawerContext.Provider>
  );
}

function DrawerTrigger(props: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

function DrawerClose(props: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="drawer-close" {...props} />;
}

const placement: Record<DrawerSide, string> = {
  bottom: "inset-x-0 bottom-0",
  top: "inset-x-0 top-0",
  right: "inset-y-0 right-0 w-[min(24rem,calc(100%-3rem))]",
  left: "inset-y-0 left-0 w-[min(24rem,calc(100%-3rem))]",
};

const shape: Record<DrawerSide, string> = {
  bottom: "max-h-[85dvh] rounded-t-2xl border-b-0 pb-[env(safe-area-inset-bottom)]",
  top: "max-h-[85dvh] rounded-b-2xl border-t-0",
  right: "h-full rounded-l-2xl border-r-0",
  left: "h-full rounded-r-2xl border-l-0",
};

/** Resists dragging away from the edge, follows freely towards it. */
const elasticity: Record<DrawerSide, Record<"top" | "bottom" | "left" | "right", number>> = {
  bottom: { top: 0.04, bottom: 1, left: 0, right: 0 },
  top: { top: 1, bottom: 0.04, left: 0, right: 0 },
  right: { top: 0, bottom: 0, left: 0.04, right: 1 },
  left: { top: 0, bottom: 0, left: 1, right: 0.04 },
};

const NO_DRAG =
  "input, textarea, select, button, a[href], [role=slider], [contenteditable=true], [data-drawer-no-drag]";

/** Whether the pointer went down on something that scrolls, between the target and the panel. */
function startsInScrollable(target: Element, panel: Element, axis: "x" | "y") {
  for (let node: Element | null = target; node && node !== panel; node = node.parentElement) {
    const overflow = getComputedStyle(node)[axis === "y" ? "overflowY" : "overflowX"];
    if (overflow !== "auto" && overflow !== "scroll") continue;
    const scrolls =
      axis === "y"
        ? node.scrollHeight > node.clientHeight + 1
        : node.scrollWidth > node.clientWidth + 1;
    if (scrolls) return true;
  }
  return false;
}

type DrawerContentProps = React.ComponentProps<typeof DialogPrimitive.Content> & {
  /** Show the grab handle. On by default for top and bottom drawers. */
  handle?: boolean;
  /** Props for the portal, e.g. a `container` to render into. Rarely needed. */
  portalProps?: React.ComponentProps<typeof DialogPrimitive.Portal>;
};

function DrawerContent({ className, handle, portalProps, children, ...props }: DrawerContentProps) {
  const { open, side, setOpen } = React.useContext(DrawerContext);
  const axis = side === "top" || side === "bottom" ? "y" : "x";
  const towardsEdge = side === "bottom" || side === "right" ? 1 : -1;
  const showHandle = handle ?? axis === "y";

  const panel = React.useRef<HTMLDivElement>(null);
  const controls = useDragControls();
  const offset = useMotionValue(0);
  const size = () => (axis === "y" ? panel.current?.offsetHeight : panel.current?.offsetWidth) || 1;
  const backdrop = React.useRef<HTMLDivElement>(null);

  // Fade the backdrop as the panel is dragged towards its edge.
  useMotionValueEvent(offset, "change", (value) => {
    const progress = Math.min(Math.max((value * towardsEdge) / size(), 0), 1);
    backdrop.current?.style.setProperty("--drawer-backdrop", String(1 - progress));
  });

  React.useEffect(() => {
    if (open) offset.set(0);
  }, [open, offset]);

  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target as Element;
    if (target.closest(NO_DRAG) || !panel.current) return;
    if (startsInScrollable(target, panel.current, axis)) return;
    controls.start(event);
  };

  const endDrag = (_: PointerEvent, info: PanInfo) => {
    const travelled = info.offset[axis] * towardsEdge;
    const speed = info.velocity[axis] * towardsEdge;
    if (travelled > size() / 3 || (speed > 500 && travelled > 8)) {
      // Leave the panel where the finger let go and slide out from there.
      offset.stop();
      setOpen(false);
    }
  };

  const hidden = `${towardsEdge * 100}%`;
  const away = axis === "y" ? { y: hidden } : { x: hidden };
  const home = axis === "y" ? { y: 0 } : { x: 0 };

  return (
    <AnimatePresence>
      {open && (
        <DialogPrimitive.Portal forceMount {...portalProps}>
          {/* The backdrop fades with a CSS transition on Radix's open/closed state. */}
          <DialogPrimitive.Overlay
            forceMount
            ref={backdrop}
            data-slot="drawer-overlay"
            className={cn(
              "fixed inset-0 z-50",
              "transition-opacity duration-(--duration-slow) ease-(--ease-smooth) starting:opacity-0 data-[state=closed]:opacity-0 data-[state=closed]:duration-(--duration-base)",
              // Dragging the panel towards its edge scales the colour's alpha down.
              "bg-[rgb(0_0_0/calc(0.4*var(--drawer-backdrop,1)))] dark:bg-[rgb(0_0_0/calc(0.6*var(--drawer-backdrop,1)))]",
            )}
          />
          <DialogPrimitive.Content forceMount asChild {...props}>
            <motion.div
              data-slot="drawer-content"
              data-side={side}
              initial={away}
              animate={{ ...home, transition: { type: "spring", stiffness: 380, damping: 40 } }}
              exit={{ ...away, transition: { duration: 0.26, ease: [0.32, 0.72, 0, 1] } }}
              className={cn("fixed z-50 flex outline-none", placement[side])}
            >
              <motion.div
                ref={panel}
                style={axis === "y" ? { y: offset } : { x: offset }}
                drag={axis}
                dragListener={false}
                dragControls={controls}
                dragConstraints={{ top: 0, bottom: 0, left: 0, right: 0 }}
                dragElastic={elasticity[side]}
                dragTransition={{ bounceStiffness: 500, bounceDamping: 40 }}
                onPointerDown={startDrag}
                onDragEnd={endDrag}
                className={cn(
                  "relative flex w-full flex-col border bg-surface text-surface-foreground shadow-xl",
                  shape[side],
                  className,
                )}
              >
                {showHandle && (
                  <div
                    aria-hidden="true"
                    className={cn(
                      "mx-auto h-1.5 w-10 shrink-0 cursor-grab rounded-full bg-muted-foreground/30 active:cursor-grabbing",
                      side === "top" ? "order-last mb-3" : "mt-3",
                    )}
                  />
                )}
                {children}
              </motion.div>
            </motion.div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      )}
    </AnimatePresence>
  );
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="drawer-header" className={cn("grid gap-1 p-5 pb-3", className)} {...props} />
  );
}

/** The drawer's main content. It scrolls when it doesn't fit, and dragging there scrolls. */
function DrawerBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-body"
      className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-2", className)}
      {...props}
    />
  );
}

function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn("mt-auto flex flex-col gap-2 p-5 pt-3", className)}
      {...props}
    />
  );
}

function DrawerTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="drawer-title"
      className={cn("text-lg leading-snug font-semibold", className)}
      {...props}
    />
  );
}

function DrawerDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="drawer-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  type DrawerContentProps,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  type DrawerProps,
  type DrawerSide,
  DrawerTitle,
  DrawerTrigger,
};
