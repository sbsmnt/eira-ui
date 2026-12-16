"use client";

import { AnimatePresence, motion, type PanInfo } from "motion/react";
import * as React from "react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Short messages about something that just happened: saved, sent, failed.
 *
 *   <Toaster />                                   // once, near the root of the app
 *
 *   toast("Draft saved");
 *   toast.success("Invite sent", { description: "Ada will get an email shortly." });
 *   toast.error("Couldn't upload report.pdf", { action: { label: "Retry", onClick: retry } });
 *   toast.promise(save(), { loading: "Saving…", success: "Saved", error: "Couldn't save" });
 *
 * New toasts slide in from the edge and stack, the older ones tucked behind. Hover or focus
 * the stack to fan it out; swipe a toast sideways to dismiss it. Toasts close themselves after
 * a few seconds, but not while the stack is hovered or focused, or the tab is in the
 * background. Each one is read out by screen readers, errors straight away.
 */

type ToastVariant = "default" | "success" | "info" | "warning" | "error" | "loading";

type ToastAction = { label: React.ReactNode; onClick: () => void };

type ToastOptions = {
  /** Pass an existing toast's id to update it in place, e.g. from loading to success. */
  id?: string;
  description?: React.ReactNode;
  variant?: ToastVariant;
  /** Milliseconds before it closes. `Infinity` keeps it until dismissed. Loading toasts stay. */
  duration?: number;
  /** One button, e.g. Undo or Retry. Clicking it also closes the toast. */
  action?: ToastAction;
  /** Shows a close button. On by default. */
  dismissible?: boolean;
  /** Called when the toast closes, however it closes. */
  onDismiss?: (id: string) => void;
};

type ToastData = Omit<ToastOptions, "id" | "variant"> & {
  id: string;
  title: React.ReactNode;
  variant: ToastVariant;
  /** Changes on every update, which restarts the timer. */
  version: number;
};

/* ---------- Store ---------- */

let toasts: ToastData[] = [];
let counter = 0;
const listeners = new Set<() => void>();
const empty: ToastData[] = [];

function setToasts(next: ToastData[]) {
  toasts = next;
  for (const listener of listeners) listener();
}

function show(title: React.ReactNode, options: ToastOptions = {}) {
  const id = options.id ?? `toast-${++counter}`;
  const existing = toasts.find((item) => item.id === id);
  const next: ToastData = {
    ...existing,
    ...options,
    id,
    title,
    variant: options.variant ?? "default",
    version: (existing?.version ?? 0) + 1,
  };
  setToasts(existing ? toasts.map((item) => (item.id === id ? next : item)) : [next, ...toasts]);
  return id;
}

/** Closes one toast, or all of them without an id. */
function dismiss(id?: string) {
  const closing = id === undefined ? toasts : toasts.filter((item) => item.id === id);
  if (closing.length === 0) return;
  setToasts(id === undefined ? [] : toasts.filter((item) => item.id !== id));
  for (const item of closing) item.onDismiss?.(item.id);
}

type Message<T> = React.ReactNode | ((value: T) => React.ReactNode);
const resolve = <T,>(message: Message<T>, value: T) =>
  typeof message === "function" ? message(value) : message;

/** Shows a loading toast that turns into success or error when the promise settles. */
function promise<T>(
  task: Promise<T> | (() => Promise<T>),
  messages: { loading: React.ReactNode; success: Message<T>; error: Message<unknown> },
  options: Omit<ToastOptions, "variant" | "id"> = {},
) {
  const id = show(messages.loading, { ...options, variant: "loading" });
  const running = typeof task === "function" ? task() : task;
  running.then(
    (value) => show(resolve(messages.success, value), { ...options, id, variant: "success" }),
    (error: unknown) => show(resolve(messages.error, error), { ...options, id, variant: "error" }),
  );
  return { id, unwrap: () => running };
}

type Shortcut = (title: React.ReactNode, options?: Omit<ToastOptions, "variant">) => string;
const variantShortcut =
  (variant: ToastVariant): Shortcut =>
  (title, options) =>
    show(title, { ...options, variant });

const toast = Object.assign(show, {
  success: variantShortcut("success"),
  info: variantShortcut("info"),
  warning: variantShortcut("warning"),
  error: variantShortcut("error"),
  loading: variantShortcut("loading"),
  promise,
  dismiss,
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The toasts on screen, newest first. */
function useToasts() {
  return React.useSyncExternalStore(
    subscribe,
    () => toasts,
    () => empty,
  );
}

/* ---------- Toaster ---------- */

type ToastPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

type ToasterProps = {
  position?: ToastPosition;
  /** Default milliseconds before a toast closes. */
  duration?: number;
  /** How many toasts show in the stack; older ones wait, hidden, behind. */
  visibleToasts?: number;
  /** Space between toasts when the stack fans out. */
  gap?: number;
  /** Accessible name of the region. */
  label?: string;
  className?: string;
};

const positionClasses: Record<ToastPosition, string> = {
  "top-left": "top-4 left-4 sm:top-6 sm:left-6",
  "top-center": "top-4 left-1/2 -translate-x-1/2 sm:top-6",
  "top-right": "top-4 right-4 sm:top-6 sm:right-6",
  "bottom-left": "bottom-4 left-4 sm:bottom-6 sm:left-6",
  "bottom-center": "bottom-4 left-1/2 -translate-x-1/2 sm:bottom-6",
  "bottom-right": "bottom-4 right-4 sm:bottom-6 sm:right-6",
};

/** How far each older toast peeks out from behind the one in front. */
const PEEK = 10;

function Toaster({
  position = "bottom-right",
  duration = 4000,
  visibleToasts = 3,
  gap = 12,
  label = "Notifications",
  className,
}: ToasterProps) {
  const items = useToasts();
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [heights, setHeights] = React.useState<Record<string, number>>({});
  const hidden = useDocumentHidden();
  // Which way a swiped toast leaves, read by its exit animation.
  const swipes = React.useRef<Record<string, number>>({});

  const expanded = (hovered || focused) && items.length > 0;
  const fromTop = position.startsWith("top");

  const onHeight = React.useCallback((id: string, height: number) => {
    setHeights((current) => (current[id] === height ? current : { ...current, [id]: height }));
  }, []);

  React.useEffect(() => {
    if (items.length === 0) {
      setHovered(false);
      setFocused(false);
    }
  }, [items.length]);

  const shown = items.slice(0, visibleToasts);
  const frontHeight = heights[items[0]?.id ?? ""] ?? 0;
  const offsets: number[] = [];
  let total = 0;
  for (const item of shown) {
    offsets.push(total);
    total += (heights[item.id] ?? 0) + gap;
  }
  total = Math.max(total - gap, 0);
  const front = items[0];

  return (
    <section
      aria-label={label}
      data-slot="toaster"
      className={cn(
        "pointer-events-none fixed z-50 w-[22.5rem] max-w-[calc(100vw-2rem)]",
        positionClasses[position],
        className,
      )}
    >
      {/* Announced from regions that are always on the page, so screen readers notice changes. */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {front && front.variant !== "error" && (
          <>
            {front.title} {front.description}
          </>
        )}
      </div>
      <div aria-live="assertive" aria-atomic="true" className="sr-only">
        {front?.variant === "error" && (
          <>
            {front.title} {front.description}
          </>
        )}
      </div>

      <motion.ol
        className="pointer-events-auto relative"
        initial={false}
        animate={{ height: expanded ? total : frontHeight + (shown.length - 1) * PEEK }}
        transition={spring.smooth}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
      >
        <AnimatePresence custom={swipes.current}>
          {items.map((item, index) => (
            <ToastItem
              key={item.id}
              toast={item}
              index={index}
              expanded={expanded}
              fromTop={fromTop}
              offset={offsets[index] ?? 0}
              frontHeight={frontHeight}
              height={heights[item.id]}
              hiddenInStack={index >= visibleToasts}
              count={items.length}
              duration={item.duration ?? duration}
              paused={expanded || hidden}
              onHeight={onHeight}
              onSwipe={(direction) => {
                swipes.current[item.id] = direction;
                dismiss(item.id);
              }}
            />
          ))}
        </AnimatePresence>
      </motion.ol>
    </section>
  );
}

function useDocumentHidden() {
  return React.useSyncExternalStore(
    (listener) => {
      document.addEventListener("visibilitychange", listener);
      return () => document.removeEventListener("visibilitychange", listener);
    },
    () => document.hidden,
    () => false,
  );
}

type ToastItemProps = {
  toast: ToastData;
  index: number;
  expanded: boolean;
  fromTop: boolean;
  offset: number;
  frontHeight: number;
  height: number | undefined;
  hiddenInStack: boolean;
  count: number;
  duration: number;
  paused: boolean;
  onHeight: (id: string, height: number) => void;
  onSwipe: (direction: number) => void;
};

function ToastItem({
  toast: item,
  index,
  expanded,
  fromTop,
  offset,
  frontHeight,
  height,
  hiddenInStack,
  count,
  duration,
  paused,
  onHeight,
  onSwipe,
}: ToastItemProps) {
  const content = React.useRef<HTMLDivElement>(null);
  const { id, variant, version } = item;
  const isFront = index === 0;

  // Measure the natural height, so the stack can fan out to exactly fit.
  React.useLayoutEffect(() => {
    const node = content.current;
    if (!node) return;
    const measure = () => onHeight(id, node.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [id, onHeight]);

  // Close after `duration`, pausing (not restarting) while the stack is hovered or hidden.
  const remaining = React.useRef(duration);
  // biome-ignore lint/correctness/useExhaustiveDependencies: an update (new version) restarts the timer.
  React.useEffect(() => {
    remaining.current = duration;
  }, [duration, version]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: as above, a new version starts a new timer.
  React.useEffect(() => {
    if (paused || variant === "loading" || !Number.isFinite(duration)) return;
    const started = Date.now();
    const timer = window.setTimeout(() => dismiss(id), Math.max(remaining.current, 0));
    return () => {
      window.clearTimeout(timer);
      remaining.current -= Date.now() - started;
    };
  }, [paused, variant, duration, id, version]);

  // Older toasts stack away from the screen edge: upwards at the bottom, downwards at the top.
  const away = fromTop ? 1 : -1;
  const y = expanded ? away * offset : away * index * PEEK;
  const scale = expanded ? 1 : 1 - index * 0.05;
  const showContent = expanded || isFront;
  const targetHeight = showContent ? height : frontHeight;

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 80 || Math.abs(info.velocity.x) > 600) {
      onSwipe(Math.sign(info.offset.x || info.velocity.x));
    }
  };

  return (
    <motion.li
      data-slot="toast"
      data-variant={variant}
      data-front={isFront || undefined}
      inert={hiddenInStack || undefined}
      aria-hidden={hiddenInStack || undefined}
      className={cn(
        "absolute inset-x-0 touch-pan-y overflow-hidden rounded-lg border bg-surface text-sm text-surface-foreground",
        "shadow-[0_8px_24px_-6px_rgb(0_0_0/0.16),0_2px_6px_-2px_rgb(0_0_0/0.08)]",
        fromTop ? "top-0 origin-bottom" : "bottom-0 origin-top",
      )}
      style={{ zIndex: count - index }}
      initial={{ opacity: 0, y: away * -24, scale: 1 }}
      animate={{
        opacity: hiddenInStack ? 0 : 1,
        y,
        scale,
        height: targetHeight ?? "auto",
      }}
      exit="exit"
      variants={{
        exit: (swipes: Record<string, number>) =>
          swipes[id]
            ? { x: `${swipes[id] * 110}%`, opacity: 0, transition: { duration: 0.2 } }
            : { opacity: 0, scale: scale - 0.05, transition: { duration: 0.18 } },
      }}
      transition={spring.smooth}
      drag={item.dismissible === false ? false : "x"}
      dragSnapToOrigin
      dragElastic={0.5}
      onDragEnd={onDragEnd}
    >
      <motion.div
        ref={content}
        className="flex items-start gap-3 p-4"
        initial={false}
        animate={{ opacity: showContent ? 1 : 0 }}
        transition={{ duration: 0.15 }}
      >
        <ToastIcon variant={variant} />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <div className="leading-snug font-medium">{item.title}</div>
          {item.description && (
            <div className="leading-snug text-muted-foreground">{item.description}</div>
          )}
        </div>
        {item.action && (
          <button
            type="button"
            onClick={() => {
              item.action?.onClick();
              dismiss(id);
            }}
            className={cn(
              "-my-1 inline-flex h-7 shrink-0 items-center rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground",
              "transition-opacity duration-(--duration-fast) hover:opacity-90",
              "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            )}
          >
            {item.action.label}
          </button>
        )}
        {item.dismissible !== false && (
          <button
            type="button"
            aria-label="Close notification"
            onClick={() => dismiss(id)}
            className={cn(
              "-my-0.5 -mr-1 inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground",
              "transition-colors duration-(--duration-fast) hover:bg-foreground/8 hover:text-foreground",
              "outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5" {...stroke}>
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </motion.div>
    </motion.li>
  );
}

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const iconPaths: Partial<Record<ToastVariant, { className: string; d: string[] }>> = {
  success: {
    className: "text-emerald-600 dark:text-emerald-400",
    d: ["M21.801 10A10 10 0 1 1 17 3.335", "m9 11 3 3L22 4"],
  },
  info: {
    className: "text-primary",
    d: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z", "M12 16v-4", "M12 8h.01"],
  },
  warning: {
    className: "text-amber-600 dark:text-amber-400",
    d: [
      "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",
      "M12 9v4",
      "M12 17h.01",
    ],
  },
  error: {
    className: "text-destructive",
    d: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z", "m15 9-6 6", "m9 9 6 6"],
  },
};

/** The variant's icon pops in, so a loading toast visibly turns into its result. */
function ToastIcon({ variant }: { variant: ToastVariant }) {
  if (variant === "default") return null;
  if (variant === "loading") {
    return (
      <motion.svg
        key="loading"
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="mt-px size-4 shrink-0 text-muted-foreground"
        animate={{ rotate: 360 }}
        transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
        {...stroke}
      >
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
      </motion.svg>
    );
  }
  const icon = iconPaths[variant];
  if (!icon) return null;
  return (
    <motion.svg
      key={variant}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("mt-px size-4 shrink-0", icon.className)}
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={spring.bouncy}
      {...stroke}
    >
      {icon.d.map((d) => (
        <path key={d} d={d} />
      ))}
    </motion.svg>
  );
}

export {
  type ToastAction,
  type ToastData,
  Toaster,
  type ToasterProps,
  type ToastOptions,
  type ToastPosition,
  type ToastVariant,
  toast,
  useToasts,
};
