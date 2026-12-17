"use client";

import * as React from "react";
import { useFieldControlProps, useShakeOnInvalid } from "@/components/ui/field";
import { cn } from "@/lib/utils";

type TextareaProps = React.ComponentProps<"textarea"> & {
  /** Grow with the text instead of scrolling. Cap it with a max height, e.g. `max-h-60`. */
  autoResize?: boolean;
};

function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }
  };
}

/** Sets the height to fit the text, borders included. */
function fitToContent(element: HTMLTextAreaElement) {
  element.style.height = "auto";
  const borders = element.offsetHeight - element.clientHeight;
  element.style.height = `${element.scrollHeight + borders}px`;
}

/**
 * A multi-line text field that can grow with its text, and joins a Field like Input does.
 *
 *   <Textarea placeholder="Tell us more…" />
 *   <Textarea autoResize rows={2} className="max-h-60" />
 *
 * With `autoResize` it fits its text as people type, up to any max height you give it.
 */
function Textarea({
  className,
  autoResize = false,
  rows = 3,
  ref,
  onInput,
  ...props
}: TextareaProps) {
  const controlProps = useFieldControlProps(props);
  const invalid = controlProps["aria-invalid"] === true || controlProps["aria-invalid"] === "true";
  const shake = useShakeOnInvalid<HTMLTextAreaElement>(invalid);
  const local = React.useRef<HTMLTextAreaElement>(null);

  // Refit when a controlled value changes from outside, e.g. cleared after sending.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the value is the trigger, not an input
  React.useLayoutEffect(() => {
    if (autoResize && local.current) fitToContent(local.current);
  }, [autoResize, props.value]);

  // Refit when the width changes, since the text wraps differently: a window resize, or the
  // layout settling after the first paint.
  React.useEffect(() => {
    const element = local.current;
    if (!autoResize || !element || typeof ResizeObserver === "undefined") return;
    // The first callback fires right away, after layout, and fits it then too.
    let width = -1;
    const observer = new ResizeObserver(() => {
      if (element.offsetWidth === width) return;
      width = element.offsetWidth;
      fitToContent(element);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [autoResize]);

  return (
    <textarea
      data-slot="textarea"
      ref={mergeRefs(ref, shake, local)}
      rows={rows}
      onInput={(event) => {
        if (autoResize) fitToContent(event.currentTarget);
        onInput?.(event);
      }}
      className={cn(
        "flex w-full min-w-0 rounded-md border border-input bg-surface px-3 py-2 text-sm text-surface-foreground shadow-xs",
        "placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground",
        "transition-[border-color,box-shadow,background-color,height] duration-(--duration-fast) ease-(--ease-smooth)",
        "hover:border-ring/60",
        "outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25",
        "aria-invalid:border-destructive aria-invalid:hover:border-destructive aria-invalid:focus-visible:ring-destructive/20",
        "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 disabled:shadow-none",
        "[&[readonly]]:bg-muted [&[readonly]]:focus-visible:ring-0",
        autoResize ? "resize-none overflow-y-auto" : "resize-y",
        className,
      )}
      {...controlProps}
    />
  );
}

export { Textarea, type TextareaProps };
