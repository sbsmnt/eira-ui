"use client";

import type { VariantProps } from "class-variance-authority";
import { AnimatePresence, motion, useAnimate, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { buttonVariants } from "@/components/ui/button";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A button that copies text, with its icon turning into a check once it's done.
 *
 *   <CopyButton value="npm install eira" />
 *   <CopyButton value={apiKey} label="Copy key" variant="outline" size="sm" showLabel />
 *   <CopyButton value={() => window.location.href} label="Copy link" />
 *
 * `value` can be a string or a function, sync or async, called at the moment of copying, so
 * it can copy something that changes or has to be fetched. With `showLabel` the label rolls
 * to "Copied"; icon-only buttons pop a "Copied" bubble instead. Either way the result is
 * announced to screen readers, and a failed copy shakes the button and says so. Copying
 * falls back to a hidden text area where the Clipboard API isn't available, such as on
 * plain http. `useCopyToClipboard` is the same behaviour for a trigger of your own.
 */

type CopyValue = string | (() => string | Promise<string>);
type CopyStatus = "idle" | "copied" | "failed";

/** Copies through a hidden text area, for where navigator.clipboard isn't allowed. */
function copyWithTextArea(text: string) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  const done = typeof document.execCommand === "function" && document.execCommand("copy");
  area.remove();
  if (!done) throw new Error("Copying isn't available here");
}

/**
 * Copies text and reports how it went for `timeout` ms: "copied" or "failed", then "idle".
 */
function useCopyToClipboard({ timeout = 1800 }: { timeout?: number } = {}) {
  const [status, setStatus] = React.useState<CopyStatus>("idle");
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const copy = React.useCallback(
    async (value: CopyValue) => {
      let next: CopyStatus = "copied";
      try {
        const text = typeof value === "function" ? await value() : value;
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          copyWithTextArea(text);
        }
      } catch {
        next = "failed";
      }
      setStatus(next);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setStatus("idle"), timeout);
      return next === "copied";
    },
    [timeout],
  );

  return { status, copied: status === "copied", copy };
}

type CopyButtonProps = Omit<React.ComponentProps<"button">, "value" | "children" | "onCopy"> &
  VariantProps<typeof buttonVariants> & {
    /** What to copy, or a function giving it at the moment of copying. */
    value: CopyValue;
    /** The button's name, shown with `showLabel`. Default "Copy". */
    label?: string;
    /** Said once copied. Default "Copied". */
    copiedLabel?: string;
    /** Said when copying fails. Default "Couldn't copy". */
    failedLabel?: string;
    /** Show the label next to the icon. */
    showLabel?: boolean;
    /** How long the copied state lasts, in ms. Default 1800. */
    timeout?: number;
    onCopy?: (text: string) => void;
    onCopyError?: () => void;
  };

function CopyIcon({ status, reduced }: { status: CopyStatus; reduced: boolean }) {
  return (
    // Both icons share one grid cell, so the leaving and arriving ones stay centred.
    <span
      aria-hidden="true"
      className="grid place-items-center [&>*]:col-start-1 [&>*]:row-start-1"
    >
      <AnimatePresence initial={false}>
        <motion.svg
          key={status}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={
            reduced
              ? { opacity: 0 }
              : { scale: 0.4, opacity: 0, rotate: status === "idle" ? 0 : -45 }
          }
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          exit={reduced ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
          transition={spring.bouncy}
          className={cn(
            "size-4 shrink-0",
            status === "copied" && "text-emerald-600 dark:text-emerald-400",
            status === "failed" && "text-destructive",
          )}
        >
          {status === "copied" ? (
            <motion.path
              d="M20 6 9 17l-5-5"
              initial={reduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: duration.base, ease: ease.smooth, delay: 0.05 }}
            />
          ) : status === "failed" ? (
            <path d="M18 6 6 18M6 6l12 12" />
          ) : (
            <>
              <rect width="14" height="14" x="8" y="8" rx="2" />
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
            </>
          )}
        </motion.svg>
      </AnimatePresence>
    </span>
  );
}

function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  failedLabel = "Couldn't copy",
  showLabel = false,
  timeout,
  onCopy,
  onCopyError,
  variant = "ghost",
  size,
  className,
  onClick,
  ...props
}: CopyButtonProps) {
  const reduced = Boolean(useReducedMotionConfig());
  const { status, copy } = useCopyToClipboard({ timeout });
  const [scope, animate] = useAnimate<HTMLButtonElement>();
  const said = status === "copied" ? copiedLabel : status === "failed" ? failedLabel : label;

  const run = async () => {
    let text = "";
    const ok = await copy(async () => {
      text = typeof value === "function" ? await value() : value;
      return text;
    });
    if (ok) onCopy?.(text);
    else {
      onCopyError?.();
      if (!reduced && scope.current) {
        animate(scope.current, { x: [0, -5, 5, -3, 3, 0] }, { duration: 0.4, ease: "easeOut" });
      }
    }
  };

  return (
    <button
      ref={scope}
      type="button"
      data-slot="copy-button"
      data-status={status}
      aria-label={showLabel ? undefined : label}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) void run();
      }}
      className={cn(
        buttonVariants({ variant, size: size ?? (showLabel ? "sm" : "icon") }),
        !showLabel && !size && "size-8",
        "relative",
        className,
      )}
      {...props}
    >
      <CopyIcon status={status} reduced={reduced} />
      {showLabel && (
        // The label's width eases between "Copy" and "Copied" instead of jumping.
        <motion.span layout={!reduced} className="relative inline-grid overflow-hidden">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={said}
              initial={reduced ? { opacity: 0 } : { y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduced ? { opacity: 0 } : { y: "-100%", opacity: 0 }}
              transition={spring.snappy}
              className="whitespace-nowrap"
            >
              {said}
            </motion.span>
          </AnimatePresence>
        </motion.span>
      )}
      {!showLabel && (
        <AnimatePresence>
          {status !== "idle" && (
            <motion.span
              key={status}
              aria-hidden="true"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: spring.bouncy }}
              exit={{ opacity: 0, y: reduced ? 0 : -4, transition: { duration: duration.fast } }}
              className={cn(
                "pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap shadow-md",
                status === "failed"
                  ? "bg-destructive text-destructive-foreground"
                  : "bg-foreground text-background",
              )}
            >
              {said}
            </motion.span>
          )}
        </AnimatePresence>
      )}
      {/* Announces the outcome; the visible text alone may not be read out. */}
      <span role="status" aria-live="polite" className="sr-only">
        {status === "idle" ? "" : said}
      </span>
    </button>
  );
}

export { CopyButton, type CopyButtonProps, type CopyStatus, useCopyToClipboard };
