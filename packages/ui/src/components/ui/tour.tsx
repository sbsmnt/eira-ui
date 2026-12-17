"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A guided walk through a page: a spotlight on one thing at a time, with a card that explains it.
 *
 *   const steps = [
 *     { target: "#search", title: "Find anything", description: "Search files and people." },
 *     { target: inviteRef, title: "Bring your team", description: "Invite them by email." },
 *   ];
 *   <Tour steps={steps} open={open} onOpenChange={setOpen} />
 *
 * The spotlight glides from one target to the next while the page scrolls it into view, and the
 * card follows, on the side you choose or whichever side has room. It's a modal dialog: focus
 * moves into the card and stays there, Escape or the close button ends the tour, and the arrow
 * keys go back and forward. A step whose target isn't on the page shows its card in the middle.
 * `onFinish` runs when the last step's button is pressed, not when the tour is closed early.
 */

type TourStep = {
  /** A CSS selector or a ref to the element to point at. Leave it out for a centred card. */
  target?: string | React.RefObject<HTMLElement | null>;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Where the card goes. Default "bottom"; it flips if there's no room. */
  side?: "top" | "bottom" | "left" | "right";
};

type TourProps = {
  steps: TourStep[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The step showing, from 0. */
  step?: number;
  defaultStep?: number;
  onStepChange?: (step: number) => void;
  /** Called when the last step's button is pressed. */
  onFinish?: () => void;
  /** Room around the target inside the spotlight, in pixels. Default 8. */
  padding?: number;
  /** Labels for the buttons. */
  labels?: { back?: string; next?: string; finish?: string; close?: string };
  className?: string;
};

type Box = { top: number; left: number; width: number; height: number };

const margin = 12;
const cardWidth = 320;

function resolve(target: TourStep["target"]): HTMLElement | null {
  if (!target || typeof document === "undefined") return null;
  if (typeof target === "string") return document.querySelector<HTMLElement>(target);
  return target.current;
}

/** The target's box, kept up to date as the page scrolls or resizes. */
function useTargetBox(element: HTMLElement | null, padding: number, active: boolean) {
  const [box, setBox] = React.useState<Box | null>(null);
  React.useLayoutEffect(() => {
    if (!active || !element) {
      setBox(null);
      return;
    }
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = element.getBoundingClientRect();
        setBox({
          top: rect.top - padding,
          left: rect.left - padding,
          width: rect.width + padding * 2,
          height: rect.height + padding * 2,
        });
      });
    };
    measure();
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [element, padding, active]);
  return box;
}

/** Where the card goes: on the preferred side if it fits, else the opposite, else below. */
function placeCard(
  box: Box | null,
  side: TourStep["side"],
  card: { width: number; height: number },
) {
  const view = { width: window.innerWidth, height: window.innerHeight };
  const clampX = (x: number) => Math.min(Math.max(x, margin), view.width - card.width - margin);
  const clampY = (y: number) => Math.min(Math.max(y, margin), view.height - card.height - margin);
  if (!box) {
    return { x: clampX((view.width - card.width) / 2), y: clampY((view.height - card.height) / 2) };
  }
  const gap = 12;
  const fits = {
    top: box.top - gap - card.height >= margin,
    bottom: box.top + box.height + gap + card.height <= view.height - margin,
    left: box.left - gap - card.width >= margin,
    right: box.left + box.width + gap + card.width <= view.width - margin,
  };
  const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;
  const preferred = side ?? "bottom";
  const chosen = fits[preferred]
    ? preferred
    : fits[opposite[preferred]]
      ? opposite[preferred]
      : "bottom";
  const centreX = box.left + box.width / 2 - card.width / 2;
  const centreY = box.top + box.height / 2 - card.height / 2;
  switch (chosen) {
    case "top":
      return { x: clampX(centreX), y: clampY(box.top - gap - card.height) };
    case "left":
      return { x: clampX(box.left - gap - card.width), y: clampY(centreY) };
    case "right":
      return { x: clampX(box.left + box.width + gap), y: clampY(centreY) };
    default:
      return { x: clampX(centreX), y: clampY(box.top + box.height + gap) };
  }
}

function Tour({
  steps,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  step: stepProp,
  defaultStep = 0,
  onStepChange,
  onFinish,
  padding = 8,
  labels,
  className,
}: TourProps) {
  const reduced = Boolean(useReducedMotionConfig());
  const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };
  const [ownStep, setOwnStep] = React.useState(defaultStep);
  const last = Math.max(steps.length - 1, 0);
  const index = Math.min(Math.max(stepProp ?? ownStep, 0), last);
  const go = (next: number) => {
    const clamped = Math.min(Math.max(next, 0), last);
    if (clamped === index) return;
    if (stepProp === undefined) setOwnStep(clamped);
    onStepChange?.(clamped);
  };
  // Each opening starts from the first step, unless the step is controlled.
  const wasOpen = React.useRef(open);
  // Whatever had focus before the tour gets it back afterwards.
  const opener = React.useRef<HTMLElement | null>(null);
  // A layout effect, so it runs before the dialog moves focus into the card.
  React.useLayoutEffect(() => {
    if (open && !wasOpen.current && document.activeElement instanceof HTMLElement) {
      opener.current = document.activeElement;
    }
    if (open && !wasOpen.current && stepProp === undefined) setOwnStep(defaultStep);
    wasOpen.current = open;
  }, [open, stepProp, defaultStep]);

  const current = steps[index];
  const [element, setElement] = React.useState<HTMLElement | null>(null);
  React.useEffect(() => {
    if (!open || !current) return;
    const found = resolve(current.target);
    setElement(found);
    found?.scrollIntoView?.({
      block: "center",
      inline: "nearest",
      behavior: reduced ? "auto" : "smooth",
    });
  }, [open, current, reduced]);
  const box = useTargetBox(element, padding, open);

  const card = React.useRef<HTMLDivElement>(null);
  const [cardSize, setCardSize] = React.useState({ width: cardWidth, height: 180 });
  React.useLayoutEffect(() => {
    const node = card.current;
    if (!open || !node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() =>
      setCardSize({ width: node.offsetWidth, height: node.offsetHeight }),
    );
    observer.observe(node);
    return () => observer.disconnect();
  });
  const place =
    open && typeof window !== "undefined"
      ? placeCard(box, current?.side, cardSize)
      : { x: 0, y: 0 };
  const move = reduced ? { duration: 0 } : spring.smooth;

  const titleId = React.useId();
  const isLast = index === last;
  const finish = () => {
    setOpen(false);
    onFinish?.();
  };

  // The spotlight is a hole cut in a dimmed layer: a box with a huge shadow around it. With no
  // target, it shrinks to the middle and the whole page dims.
  const hole = box ?? {
    top: typeof window === "undefined" ? 0 : window.innerHeight / 2,
    left: typeof window === "undefined" ? 0 : window.innerWidth / 2,
    width: 0,
    height: 0,
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <AnimatePresence>
        {open && current && (
          <DialogPrimitive.Portal forceMount>
            <motion.div
              key="spotlight"
              aria-hidden="true"
              data-slot="tour-spotlight"
              className="pointer-events-none fixed z-50 rounded-lg shadow-[0_0_0_9999px_rgb(0_0_0/0.55)]"
              initial={{ ...hole, opacity: 0 }}
              animate={{ ...hole, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ ...move, opacity: { duration: duration.base, ease: ease.smooth } }}
            />
            {/* Catches clicks on the page, so the tour can't be left by accident. */}
            <div className="fixed inset-0 z-50" aria-hidden="true" />
            <DialogPrimitive.Content
              asChild
              forceMount
              aria-labelledby={titleId}
              aria-describedby={undefined}
              onKeyDown={(event) => {
                if (event.target instanceof HTMLInputElement) return;
                if (event.key === "ArrowRight") go(index + 1);
                if (event.key === "ArrowLeft") go(index - 1);
              }}
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                // After the dialog has finished tidying up, which would otherwise take it back.
                const back = opener.current;
                setTimeout(() => back?.focus({ preventScroll: true }));
              }}
              onOpenAutoFocus={(event) => {
                event.preventDefault();
                card.current?.querySelector<HTMLElement>("[data-primary]")?.focus();
              }}
            >
              <motion.div
                ref={card}
                data-slot="tour"
                className={cn(
                  "fixed top-0 left-0 z-50 grid w-80 max-w-[calc(100vw-1.5rem)] gap-3 rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg outline-none",
                  className,
                )}
                initial={{
                  x: place.x,
                  y: place.y + (reduced ? 0 : 8),
                  opacity: 0,
                  scale: reduced ? 1 : 0.96,
                }}
                animate={{ x: place.x, y: place.y, opacity: 1, scale: 1 }}
                exit={{
                  opacity: 0,
                  scale: reduced ? 1 : 0.96,
                  transition: { duration: duration.fast },
                }}
                transition={{ ...move, opacity: { duration: duration.base, ease: ease.smooth } }}
              >
                <div className="flex items-start justify-between gap-3">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                      key={index}
                      className="grid gap-1"
                      initial={{ opacity: 0, x: reduced ? 0 : 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: reduced ? 0 : -8 }}
                      transition={{ duration: duration.base, ease: ease.smooth }}
                    >
                      <DialogPrimitive.Title id={titleId} className="font-semibold leading-snug">
                        {current.title}
                      </DialogPrimitive.Title>
                      {current.description && (
                        <p className="text-sm text-muted-foreground">{current.description}</p>
                      )}
                    </motion.div>
                  </AnimatePresence>
                  <DialogPrimitive.Close
                    aria-label={labels?.close ?? "Close tour"}
                    className="-m-1 grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className="size-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                    >
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </DialogPrimitive.Close>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="sr-only">
                      Step {index + 1} of {steps.length}
                    </span>
                    {steps.map((_, dot) => (
                      <motion.span
                        // biome-ignore lint/suspicious/noArrayIndexKey: one dot per step, by place
                        key={dot}
                        aria-hidden="true"
                        className="h-1.5 rounded-full bg-primary"
                        initial={false}
                        animate={{
                          width: dot === index ? 16 : 6,
                          opacity: dot === index ? 1 : 0.3,
                        }}
                        transition={reduced ? { duration: 0 } : spring.snappy}
                      />
                    ))}
                  </div>
                  <div className="flex gap-2">
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() => go(index - 1)}
                        className="h-8 cursor-pointer rounded-md px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {labels?.back ?? "Back"}
                      </button>
                    )}
                    <button
                      type="button"
                      data-primary=""
                      onClick={() => (isLast ? finish() : go(index + 1))}
                      className="h-8 cursor-pointer rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover"
                    >
                      {isLast ? (labels?.finish ?? "Done") : (labels?.next ?? "Next")}
                    </button>
                  </div>
                </div>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

export type { TourProps, TourStep };
export { Tour };
