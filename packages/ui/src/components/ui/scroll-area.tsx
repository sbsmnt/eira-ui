"use client";

import * as ScrollAreaPrimitive from "@radix-ui/react-scroll-area";
import { animate } from "motion/react";
import * as React from "react";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A scrolling box with slim scrollbars that look the same in every browser.
 *
 *   <ScrollArea className="h-72">…long content…</ScrollArea>
 *   <ScrollArea orientation="horizontal">…a wide row…</ScrollArea>
 *
 * The scrollbars fade in while you hover or scroll, and the thumb widens under the pointer.
 * The edges with more content past them fade out softly, and the fade eases away when you
 * reach the end. Turn that off with `fade={false}`. The box keeps native scrolling, so
 * wheels, touch, keyboard and scroll anchoring work as usual.
 */

type Orientation = "vertical" | "horizontal" | "both";

type ScrollAreaProps = React.ComponentProps<typeof ScrollAreaPrimitive.Root> & {
  /** Which way it scrolls. */
  orientation?: Orientation;
  /** Fade the edges that have more content past them. */
  fade?: boolean;
  /** How far the edge fade reaches, in pixels. */
  fadeSize?: number;
  /** Classes and props for the scrolling viewport. */
  viewportClassName?: string;
  viewportRef?: React.Ref<HTMLDivElement>;
};

function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }
  };
}

const edges = ["top", "bottom", "left", "right"] as const;
type Edge = (typeof edges)[number];

/** Eases the mask's CSS variables, so an edge fades in and out instead of popping. */
function useEdgeFades(enabled: boolean, orientation: Orientation, size: number) {
  const viewport = React.useRef<HTMLDivElement>(null);
  const shown = React.useRef<Record<Edge, boolean>>({
    top: false,
    bottom: false,
    left: false,
    right: false,
  });

  const update = React.useCallback(() => {
    const node = viewport.current;
    if (!node || !enabled) return;
    const vertical = orientation !== "horizontal";
    const horizontal = orientation !== "vertical";
    const want: Record<Edge, boolean> = {
      top: vertical && node.scrollTop > 1,
      bottom: vertical && node.scrollTop + node.clientHeight < node.scrollHeight - 1,
      left: horizontal && Math.abs(node.scrollLeft) > 1,
      right: horizontal && Math.abs(node.scrollLeft) + node.clientWidth < node.scrollWidth - 1,
    };
    for (const edge of edges) {
      if (want[edge] === shown.current[edge]) continue;
      shown.current[edge] = want[edge];
      animate(
        node,
        { [`--fade-${edge}`]: `${want[edge] ? size : 0}px` },
        { duration: duration.base, ease: ease.smooth },
      );
    }
  }, [enabled, orientation, size]);

  React.useLayoutEffect(() => {
    const node = viewport.current;
    if (!node || !enabled) return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    return () => observer.disconnect();
  }, [enabled, update]);

  return { viewport, update };
}

const maskVertical =
  "linear-gradient(to bottom, transparent, #000 var(--fade-top), #000 calc(100% - var(--fade-bottom)), transparent)";
const maskHorizontal =
  "linear-gradient(to right, transparent, #000 var(--fade-left), #000 calc(100% - var(--fade-right)), transparent)";

function ScrollArea({
  orientation = "vertical",
  fade = true,
  fadeSize = 24,
  type = "hover",
  className,
  viewportClassName,
  viewportRef,
  children,
  ...props
}: ScrollAreaProps) {
  const { viewport, update } = useEdgeFades(fade, orientation, fadeSize);
  const masks =
    orientation === "both"
      ? `${maskVertical}, ${maskHorizontal}`
      : orientation === "vertical"
        ? maskVertical
        : maskHorizontal;

  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      type={type}
      className={cn("relative overflow-hidden", className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        ref={mergeRefs(viewport, viewportRef)}
        data-slot="scroll-area-viewport"
        onScroll={update}
        style={
          fade
            ? ({
                "--fade-top": "0px",
                "--fade-bottom": "0px",
                "--fade-left": "0px",
                "--fade-right": "0px",
                maskImage: masks,
                WebkitMaskImage: masks,
                maskComposite: "intersect",
                WebkitMaskComposite: "source-in",
              } as React.CSSProperties)
            : undefined
        }
        className={cn(
          "size-full rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
          viewportClassName,
        )}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      {orientation !== "horizontal" && <ScrollBar orientation="vertical" />}
      {orientation !== "vertical" && <ScrollBar orientation="horizontal" />}
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
}

/** A scrollbar for a ScrollArea. ScrollArea adds its own; use this for custom layouts. */
function ScrollBar({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.Scrollbar>) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      data-slot="scroll-area-scrollbar"
      orientation={orientation}
      forceMount
      className={cn(
        "group/bar z-10 flex touch-none p-0.5 select-none",
        "transition-[opacity,width,height] duration-(--duration-base) ease-(--ease-smooth)",
        "data-[state=hidden]:pointer-events-none data-[state=hidden]:opacity-0",
        orientation === "vertical" ? "h-full w-2.5 hover:w-3.5" : "h-2.5 flex-col hover:h-3.5",
        className,
      )}
      {...props}
    >
      <ScrollAreaPrimitive.Thumb
        data-slot="scroll-area-thumb"
        className={cn(
          "relative flex-1 rounded-full bg-foreground/20 transition-colors duration-(--duration-fast)",
          "group-hover/bar:bg-foreground/35 active:bg-foreground/45",
          // A bigger hit area than the thumb you see.
          "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-11 before:min-w-11 before:-translate-1/2",
        )}
      />
    </ScrollAreaPrimitive.Scrollbar>
  );
}

export { ScrollArea, type ScrollAreaProps, ScrollBar };
