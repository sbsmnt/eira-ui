"use client";

import type { VariantProps } from "class-variance-authority";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotionConfig,
  useTransform,
} from "motion/react";
import * as React from "react";
import { buttonVariants } from "@/components/ui/button";
import { duration, ease, presets } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A button you press and hold to confirm, for actions that are hard to undo.
 *
 *   <HoldButton variant="destructive" onComplete={deleteProject} doneLabel="Deleted">
 *     Hold to delete
 *   </HoldButton>
 *
 * While it's held, a fill sweeps across it; let go early and the fill drains away and nothing
 * happens. Once the fill reaches the end, `onComplete` runs and the label swaps for a tick and
 * `doneLabel` for a moment. Holding Space or Enter works the same as holding the pointer, and
 * screen readers hear that it needs holding. A quick click shakes it gently, as a hint.
 */

type HoldButtonProps = Omit<React.ComponentProps<"button">, "onClick"> &
  VariantProps<typeof buttonVariants> & {
    /** Runs once the button has been held all the way. */
    onComplete: () => void;
    /** How long to hold, in milliseconds. Default 1500. */
    holdDuration?: number;
    /** Shown for a moment once complete. Default "Done". */
    doneLabel?: React.ReactNode;
    /** How long the done state stays before the button resets, in milliseconds. Default 1600. */
    resetAfter?: number;
    /** Read to screen readers after the label. Default "press and hold to confirm". */
    holdHint?: string;
  };

function HoldButton({
  onComplete,
  holdDuration = 1500,
  doneLabel = "Done",
  resetAfter = 1600,
  holdHint = "press and hold to confirm",
  variant = "primary",
  size,
  disabled,
  className,
  children,
  onPointerDown,
  onKeyDown,
  onKeyUp,
  onBlur,
  ...props
}: HoldButtonProps) {
  const reduced = Boolean(useReducedMotionConfig());
  const progress = useMotionValue(0);
  const clip = useTransform(progress, (value) => `inset(0 ${(1 - value) * 100}% 0 0)`);
  const [holding, setHolding] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const run = React.useRef<ReturnType<typeof animate> | null>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const pressedAt = React.useRef(0);
  const completeRef = React.useRef(onComplete);
  completeRef.current = onComplete;

  const start = () => {
    if (disabled || done || holding) return;
    setHolding(true);
    pressedAt.current = performance.now();
    run.current?.stop();
    // Linear, so the fill is an honest clock; it picks up where a drain left off.
    run.current = animate(progress, 1, {
      duration: (holdDuration / 1000) * (1 - progress.get()),
      ease: "linear",
      onComplete: () => {
        setHolding(false);
        setDone(true);
        navigator.vibrate?.(20);
        completeRef.current();
      },
    });
  };

  const cancel = () => {
    if (!holding) return;
    setHolding(false);
    run.current?.stop();
    run.current = animate(progress, 0, { duration: duration.base, ease: ease.smooth });
    // A tap rather than a hold: nudge it, to hint that it needs holding.
    if (performance.now() - pressedAt.current < 250 && !reduced && button.current) {
      animate(button.current, { x: [0, -4, 4, -2, 0] }, { duration: 0.32 });
    }
  };

  React.useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => {
      setDone(false);
      animate(progress, 0, { duration: duration.base, ease: ease.smooth });
    }, resetAfter);
    return () => clearTimeout(timer);
  }, [done, resetAfter, progress]);

  React.useEffect(() => () => run.current?.stop(), []);

  const hintId = React.useId();

  return (
    <>
      <button
        ref={button}
        type="button"
        data-slot="hold-button"
        data-state={done ? "done" : holding ? "holding" : "idle"}
        disabled={disabled}
        aria-describedby={hintId}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          if (event.button !== 0) return;
          // Keeps the hold going if the pointer drifts off the button.
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            // A pointer the browser doesn't track: hold without capture.
          }
          start();
        }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.key !== " " && event.key !== "Enter") return;
          // The button's own click on Enter or Space would do nothing useful here.
          event.preventDefault();
          if (!event.repeat) start();
        }}
        onKeyUp={(event) => {
          onKeyUp?.(event);
          if (event.key === " " || event.key === "Enter") cancel();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          cancel();
        }}
        onContextMenu={(event) => event.preventDefault()}
        className={cn(
          buttonVariants({ variant, size }),
          // The press squash would fight the fill; the fill is the feedback here.
          "touch-none overflow-hidden active:scale-100 [-webkit-touch-callout:none]",
          className,
        )}
        {...props}
      >
        {/* The fill: a lighter layer that sweeps in from the start edge. */}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-current opacity-20"
          style={{ clipPath: clip }}
        />
        <span className="relative inline-grid place-items-center [&>*]:col-start-1 [&>*]:row-start-1">
          <AnimatePresence initial={false}>
            {done && (
              <motion.span
                key="done"
                className="inline-flex items-center gap-[inherit]"
                {...presets.pop}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none">
                  <motion.path
                    d="M5 12.5 10 17.5 19 7"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: reduced ? 1 : 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: duration.slow, ease: ease.smooth }}
                  />
                </svg>
                {doneLabel}
              </motion.span>
            )}
          </AnimatePresence>
          {/* Always laid out, so the button keeps its width while it says it's done. */}
          <motion.span
            className="inline-flex items-center gap-[inherit]"
            aria-hidden={done || undefined}
            initial={false}
            animate={done ? { opacity: 0, scale: reduced ? 1 : 0.8 } : { opacity: 1, scale: 1 }}
            transition={{ duration: duration.fast, ease: ease.smooth }}
          >
            {children}
          </motion.span>
        </span>
        {/* Hidden, so it stays out of the name but is still read as the description. */}
        <span id={hintId} hidden>
          {holdHint}
        </span>
      </button>
      <span className="sr-only" aria-live="polite">
        {done ? doneLabel : ""}
      </span>
    </>
  );
}

export type { HoldButtonProps };
export { HoldButton };
