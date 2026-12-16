"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * What an AI agent did on its way to an answer: its thinking, the tools it called with their
 * inputs and results, and how long each step took, streaming in as they happen.
 *
 *   <Trace status="running">
 *     <TraceStep kind="thinking" title="Planning the change" status="done" duration={1200} />
 *     <TraceStep kind="search" title="Searched for “useTheme”" status="done" duration={340}>
 *       <TraceStepContent>12 results in 4 files</TraceStepContent>
 *     </TraceStep>
 *     <TraceStep kind="edit" title="Editing theme-toggle.tsx" status="running" />
 *   </Trace>
 *
 * The header sums the run up ("Working…" with a shimmer, then "Worked for 8s") and folds the
 * steps away. New steps slide in, the running one spins a ring round its icon, and the line
 * to the next step draws down once a step finishes. Steps with content open on click. The
 * list is a live region, so screen readers hear each new step.
 */

type TraceStatus = "pending" | "running" | "done" | "error";

/** "820ms", "1.2s", "1m 05s". */
function formatDuration(ms: number) {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds < 10 ? seconds.toFixed(1) : Math.round(seconds)}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${String(Math.round(seconds % 60)).padStart(2, "0")}s`;
}

/** Text with a light that sweeps across it, for work in progress. Still under reduced motion. */
function Shimmer({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduced = useReducedMotionConfig();
  if (reduced) return <span className={className}>{children}</span>;
  return (
    <motion.span
      className={cn(
        "bg-[linear-gradient(90deg,var(--muted-foreground)_0%,var(--muted-foreground)_40%,var(--foreground)_50%,var(--muted-foreground)_60%,var(--muted-foreground)_100%)] bg-size-[250%_100%] bg-clip-text text-transparent",
        className,
      )}
      initial={{ backgroundPosition: "100% 0" }}
      animate={{ backgroundPosition: "0% 0" }}
      transition={{ duration: 1.6, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
    >
      {children}
    </motion.span>
  );
}

const icons = {
  thinking: (
    <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Zm6 12 .8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8L18 15Z" />
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  tool: (
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9l-3.8 3.8Z" />
  ),
  read: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </>
  ),
  edit: <path d="M12 20h9M16.4 3.6a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.4-12.4Z" />,
  terminal: <path d="m4 17 6-5-6-5M12 19h8" />,
  answer: <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22l5.9-2Z" />,
} as const;

type TraceKind = keyof typeof icons;

type TraceContextValue = { status: TraceStatus };
const TraceContext = React.createContext<TraceContextValue>({ status: "done" });

type TraceProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** The run as a whole. "running" shimmers the header; "error" marks it in red. */
  status?: TraceStatus;
  /** Replaces the summary in the header. */
  title?: React.ReactNode;
  /** How long the run took, in milliseconds, for the summary ("Worked for 8.2s"). */
  duration?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

function Trace({
  status = "done",
  title,
  duration: total,
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  className,
  children,
  ...props
}: TraceProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setUncontrolled(next);
    onOpenChange?.(next);
  };
  const listId = React.useId();
  const count = React.Children.toArray(children).filter(React.isValidElement).length;

  const summary =
    title ??
    (status === "running"
      ? "Working…"
      : status === "error"
        ? "Stopped after an error"
        : status === "pending"
          ? "Waiting to start"
          : total != null
            ? `Worked for ${formatDuration(total)}`
            : "Finished");

  return (
    <TraceContext.Provider value={{ status }}>
      <div data-slot="trace" data-status={status} className={cn("text-sm", className)} {...props}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen(!open)}
          className={cn(
            "group/trace -mx-1.5 flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-muted-foreground outline-none",
            "transition-colors duration-(--duration-fast) hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          <span
            className={cn(
              "font-medium",
              status === "error" && "text-destructive",
              status === "done" && "text-foreground/80",
            )}
          >
            {status === "running" && title == null ? <Shimmer>{summary}</Shimmer> : summary}
          </span>
          {count > 0 && (
            <span className="text-xs tabular-nums">
              · {count} {count === 1 ? "step" : "steps"}
            </span>
          )}
          <motion.svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            animate={{ rotate: open ? 90 : 0 }}
            transition={spring.snappy}
            className="size-3.5"
          >
            <path d="m6 4 4 4-4 4" />
          </motion.svg>
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              key="steps"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={spring.smooth}
              className="overflow-hidden"
            >
              <ol id={listId} aria-live="polite" className="grid pt-2">
                {/* toArray keys steps written out by hand, which AnimatePresence needs. */}
                <AnimatePresence initial={false}>
                  {React.Children.toArray(children)}
                </AnimatePresence>
              </ol>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </TraceContext.Provider>
  );
}

type TraceStepProps = Omit<React.ComponentProps<typeof motion.li>, "title" | "children"> & {
  /** Picks the icon: thinking, search, tool, read, edit, terminal or answer. */
  kind?: TraceKind;
  /** Replaces the kind's icon. */
  icon?: React.ReactNode;
  title: React.ReactNode;
  /** A second, quieter part of the title, such as a file path or query. */
  description?: React.ReactNode;
  status?: TraceStatus;
  /** How long the step took, in milliseconds. */
  duration?: number;
  /** Open the step's content to begin with. */
  defaultOpen?: boolean;
  children?: React.ReactNode;
};

function TraceStep({
  kind = "tool",
  icon,
  title,
  description,
  status = "done",
  duration: elapsed,
  defaultOpen = false,
  className,
  children,
  ...props
}: TraceStepProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const contentId = React.useId();
  const reduced = useReducedMotionConfig();
  const hasContent = React.Children.count(children) > 0;
  const finished = status === "done" || status === "error";

  const row = (
    <>
      <span className="min-w-0 flex-1 truncate">
        <span
          className={cn(
            "font-medium text-foreground",
            status === "pending" && "text-muted-foreground",
            status === "error" && "text-destructive",
          )}
        >
          {status === "running" ? <Shimmer>{title}</Shimmer> : title}
        </span>
        {description && <span className="ml-1.5 text-muted-foreground">{description}</span>}
      </span>
      {elapsed != null && finished && (
        <motion.span
          initial={reduced ? false : { opacity: 0, x: 4 }}
          animate={{ opacity: 1, x: 0 }}
          transition={spring.snappy}
          className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums"
        >
          {formatDuration(elapsed)}
        </motion.span>
      )}
      {hasContent && (
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          animate={{ rotate: open ? 180 : 0 }}
          transition={spring.snappy}
          className="size-3.5 shrink-0 text-muted-foreground"
        >
          <path d="m4 6 4 4 4-4" />
        </motion.svg>
      )}
    </>
  );

  return (
    <motion.li
      data-slot="trace-step"
      data-status={status}
      layout="position"
      initial={reduced ? false : { opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: duration.fast } }}
      transition={spring.smooth}
      className={cn("group/step relative grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3", className)}
      {...props}
    >
      {/* The rail: the step's icon, then a line down to the next step. */}
      <div className="relative flex flex-col items-center">
        <StepIcon status={status}>{icon ?? <TraceIcon kind={kind} />}</StepIcon>
        <div className="relative w-px flex-1 bg-border/60 group-last/step:hidden">
          <motion.div
            className="absolute inset-0 origin-top bg-border"
            initial={false}
            animate={{ scaleY: finished ? 1 : 0 }}
            transition={{ duration: duration.slow, ease: ease.smooth }}
          />
        </div>
      </div>
      <div className="min-w-0 pb-4 group-last/step:pb-0">
        {hasContent ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={contentId}
            onClick={() => setOpen((current) => !current)}
            className="-mx-1.5 flex min-h-6 w-[calc(100%+0.75rem)] cursor-pointer items-center gap-2 rounded-md px-1.5 text-left outline-none transition-colors duration-(--duration-fast) hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring"
          >
            {row}
          </button>
        ) : (
          <div className="flex min-h-6 items-center gap-2">{row}</div>
        )}
        {hasContent && (
          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                id={contentId}
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={spring.smooth}
                className="overflow-hidden"
              >
                <div className="pt-2">{children}</div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </motion.li>
  );
}

function TraceIcon({ kind }: { kind: TraceKind }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[kind]}
    </svg>
  );
}

/** The step's icon in a circle; a ring spins round it while the step runs. */
function StepIcon({ status, children }: { status: TraceStatus; children: React.ReactNode }) {
  const reduced = useReducedMotionConfig();
  return (
    <span
      className={cn(
        "relative flex size-6 shrink-0 items-center justify-center rounded-full border bg-surface text-muted-foreground [&_svg]:size-3.5",
        "transition-[color,border-color,background-color] duration-(--duration-base)",
        status === "pending" && "border-dashed text-muted-foreground/60",
        status === "running" && "border-transparent text-primary",
        status === "done" && "text-foreground",
        status === "error" && "border-destructive/50 bg-destructive/10 text-destructive",
      )}
    >
      {status === "running" && (
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="absolute -inset-px size-[calc(100%+2px)]! text-primary"
          animate={reduced ? undefined : { rotate: 360 }}
          transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
        >
          <circle
            cx="12"
            cy="12"
            r="11"
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.2}
            strokeWidth={1.5}
          />
          <path
            d="M12 1a11 11 0 0 1 11 11"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        </motion.svg>
      )}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={status === "error" ? "error" : "icon"}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.5, opacity: 0 }}
          transition={spring.bouncy}
          className="flex"
        >
          {status === "error" ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
            >
              <path d="M12 7v6M12 17h.01" />
            </svg>
          ) : (
            children
          )}
        </motion.span>
      </AnimatePresence>
      <span className="sr-only">
        {status === "running"
          ? "In progress"
          : status === "error"
            ? "Failed"
            : status === "pending"
              ? "Waiting"
              : "Done"}
      </span>
    </span>
  );
}

/** A step's details: what a tool was given and what it returned, a quote, a diff… */
function TraceStepContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="trace-step-content"
      className={cn("grid gap-2 text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  formatDuration,
  Trace,
  type TraceKind,
  type TraceProps,
  type TraceStatus,
  TraceStep,
  TraceStepContent,
  type TraceStepProps,
};
