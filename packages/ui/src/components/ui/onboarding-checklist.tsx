"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { confetti } from "@/components/ui/confetti";
import { ProgressCircle } from "@/components/ui/progress";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The first things to do in a new account, with a ring that fills as they get done.
 *
 *   <OnboardingChecklist
 *     title="Get started"
 *     steps={[
 *       { id: "profile", title: "Add a photo", done: true },
 *       { id: "invite", title: "Invite your team", description: "Work is better together.",
 *         done: false, action: <Button size="sm">Invite</Button> },
 *     ]}
 *     onDismiss={() => hideChecklist()}
 *   />
 *
 * You say which steps are `done`, ideally from what people really did in the app. The first
 * one that isn't opens by itself, and when it's done the next one does. For steps only they
 * can know about, pass `onDoneChange` and the circles can be ticked by hand.
 *
 * When the last step is done, it celebrates with confetti and shows `complete`. The header
 * folds the list away, down to the ring and the title.
 */

type OnboardingStep = {
  id: string;
  title: string;
  description?: React.ReactNode;
  /** What to do about it, such as a button or a link. */
  action?: React.ReactNode;
  done: boolean;
  /** Says so next to the title. It still counts towards the ring. */
  optional?: boolean;
};

function Tick({ done }: { done: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
    >
      <circle cx={12} cy={12} r={10} strokeDasharray="3 3.28" className="stroke-foreground/35" />
      <motion.circle
        cx={12}
        cy={12}
        r={11}
        className="fill-primary"
        initial={false}
        animate={{ scale: done ? 1 : 0 }}
        transition={done ? spring.bouncy : { duration: duration.fast }}
      />
      <motion.path
        d="m7.5 12.5 3 3 6-6.5"
        className="stroke-primary-foreground"
        initial={false}
        animate={{ pathLength: done ? 1 : 0, opacity: done ? 1 : 0 }}
        transition={{
          duration: duration.base,
          delay: done ? duration.fast : 0,
          ease: ease.smooth,
          opacity: { duration: 0.01, delay: done ? duration.fast : 0 },
        }}
      />
    </svg>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      initial={false}
      animate={{ rotate: open ? 180 : 0 }}
      transition={spring.snappy}
      className="size-4 shrink-0 text-muted-foreground"
    >
      <path d="m6 9 6 6 6-6" />
    </motion.svg>
  );
}

const fold = {
  initial: { height: 0, opacity: 0 },
  animate: { height: "auto", opacity: 1 },
  exit: { height: 0, opacity: 0 },
  transition: { duration: duration.slow, ease: ease.smooth },
};

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

type StepRowProps = {
  step: OnboardingStep;
  open: boolean;
  onToggle: () => void;
  onDoneChange?: (done: boolean) => void;
};

function StepRow({ step, open, onToggle, onDoneChange }: StepRowProps) {
  const id = React.useId();
  const { title, description, action, done, optional } = step;
  const opens = Boolean(description || action);
  const name = (
    <>
      <span
        className={cn(
          "relative min-w-0 transition-colors duration-(--duration-slow)",
          done && "text-muted-foreground",
        )}
      >
        {/* A line behind each line of text, which draws itself from the left. */}
        <span
          className={cn(
            "bg-linear-to-r from-current to-current bg-no-repeat [background-position:0_55%] transition-[background-size] duration-(--duration-slow) ease-(--ease-smooth) motion-reduce:transition-none",
            done ? "bg-size-[100%_1px]" : "bg-size-[0%_1px]",
          )}
        >
          {title}
        </span>
        {done && !onDoneChange && <span className="sr-only">, done</span>}
      </span>
      {optional && !done && (
        <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
          Optional
        </span>
      )}
    </>
  );
  const row = "flex min-w-0 flex-1 items-center gap-2 py-3 pr-4 pl-3 text-left text-sm font-medium";

  return (
    <li
      data-slot="onboarding-step"
      data-done={done || undefined}
      className={cn("transition-colors duration-(--duration-slow)", open && opens && "bg-muted/50")}
    >
      <div className="flex items-center pl-4">
        {onDoneChange ? (
          // biome-ignore lint/a11y/useSemanticElements: the tick is drawn, so there's no box to style
          <button
            type="button"
            role="checkbox"
            aria-checked={done}
            aria-label={title}
            onClick={() => onDoneChange(!done)}
            className="relative shrink-0 cursor-pointer rounded-full outline-none after:absolute after:-inset-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <Tick done={done} />
          </button>
        ) : (
          <span className="shrink-0">
            <Tick done={done} />
          </span>
        )}
        {opens ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-more`}
            onClick={onToggle}
            className={cn(row, ring, "cursor-pointer")}
          >
            {name}
            <span className="ml-auto">
              <Chevron open={open} />
            </span>
          </button>
        ) : (
          <div className={row}>{name}</div>
        )}
      </div>
      <div id={`${id}-more`}>
        <AnimatePresence initial={false}>
          {open && opens && (
            <motion.div {...fold} className="overflow-hidden">
              <div className="grid justify-items-start gap-3 pr-4 pb-4 pl-12 text-sm text-muted-foreground">
                {description && <div>{description}</div>}
                {action}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </li>
  );
}

type OnboardingChecklistProps = Omit<React.ComponentProps<"section">, "title" | "children"> & {
  steps: OnboardingStep[];
  title?: string;
  /** Lets people tick the steps themselves. */
  onDoneChange?: (id: string, done: boolean) => void;
  /** Shown in place of the steps when they're all done. */
  complete?: React.ReactNode;
  /** Confetti at the end. Default true. */
  celebrate?: boolean;
  /** Adds a button to put it away once everything is done. */
  onDismiss?: () => void;
  /** Whether the list starts unfolded. Default true. */
  defaultOpen?: boolean;
};

function OnboardingChecklist({
  steps,
  title = "Get started",
  onDoneChange,
  complete = "You're all set. Enjoy!",
  celebrate = true,
  onDismiss,
  defaultOpen = true,
  className,
  ...props
}: OnboardingChecklistProps) {
  const id = React.useId();
  const reduced = useReducedMotionConfig();
  const circle = React.useRef<HTMLSpanElement>(null);
  const header = React.useRef<HTMLButtonElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  const [unfolded, setUnfolded] = React.useState(defaultOpen);
  const next = steps.find(({ done }) => !done)?.id ?? null;
  const [openStep, setOpenStep] = React.useState(next);
  const count = steps.filter(({ done }) => done).length;
  const finished = steps.length > 0 && count === steps.length;

  // When the open step gets done, or there was none left to open, move on to the next.
  const doneIds = steps
    .filter(({ done }) => done)
    .map((step) => step.id)
    .join("\n");
  const before = React.useRef(doneIds);
  React.useEffect(() => {
    if (before.current === doneIds) return;
    const had = new Set(before.current.split("\n"));
    const added = doneIds.split("\n").filter((each) => each && !had.has(each));
    before.current = doneIds;
    if (added.length === 0) return;
    setOpenStep((open) => (open === null || added.includes(open) ? next : open));
  }, [doneIds, next]);

  const wasFinished = React.useRef(finished);
  React.useEffect(() => {
    if (finished && !wasFinished.current && celebrate && circle.current) {
      confetti({ origin: circle.current });
    }
    // The steps are about to go, and the focus with them.
    if (finished && list.current?.contains(document.activeElement)) header.current?.focus();
    wasFinished.current = finished;
  }, [finished, celebrate]);

  return (
    <section
      aria-label={title}
      data-slot="onboarding-checklist"
      data-complete={finished || undefined}
      className={cn(
        "w-full max-w-sm overflow-hidden rounded-xl border bg-surface text-surface-foreground shadow-xs",
        className,
      )}
      {...props}
    >
      <button
        ref={header}
        type="button"
        aria-expanded={unfolded}
        aria-controls={`${id}-steps`}
        onClick={() => setUnfolded(!unfolded)}
        className={cn(
          "flex w-full cursor-pointer items-center gap-3 rounded-[inherit] p-4 text-left",
          ring,
        )}
      >
        <span ref={circle} aria-hidden="true" className="flex">
          <ProgressCircle value={count} max={Math.max(1, steps.length)} size={36}>
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={finished ? "done" : count}
                initial={{ opacity: 0, scale: reduced ? 1 : 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduced ? 1 : 0.4 }}
                transition={spring.snappy}
                className="flex"
              >
                {finished ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-4 text-primary"
                  >
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                ) : (
                  count
                )}
              </motion.span>
            </AnimatePresence>
          </ProgressCircle>
        </span>
        <span className="grid min-w-0 flex-1">
          <span className="font-medium text-balance">{title}</span>
          <span className="text-sm text-muted-foreground">
            {finished ? "All done" : `${count} of ${steps.length} done`}
          </span>
        </span>
        <Chevron open={unfolded} />
      </button>
      <div ref={list} id={`${id}-steps`}>
        <AnimatePresence initial={false}>
          {unfolded && (
            <motion.div key={finished ? "complete" : "steps"} {...fold} className="overflow-hidden">
              {finished ? (
                <div className="grid justify-items-start gap-3 border-t p-4 text-sm">
                  <div>{complete}</div>
                  {onDismiss && (
                    <button
                      type="button"
                      onClick={onDismiss}
                      className="cursor-pointer rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Hide this list
                    </button>
                  )}
                </div>
              ) : (
                <ul className="divide-y border-t">
                  {steps.map((step) => (
                    <StepRow
                      key={step.id}
                      step={step}
                      open={openStep === step.id}
                      onToggle={() => setOpenStep(openStep === step.id ? null : step.id)}
                      onDoneChange={onDoneChange && ((done) => onDoneChange(step.id, done))}
                    />
                  ))}
                </ul>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

export { OnboardingChecklist, type OnboardingChecklistProps, type OnboardingStep };
