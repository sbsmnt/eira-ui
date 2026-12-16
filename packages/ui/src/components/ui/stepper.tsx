"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Progress through a flow of numbered steps, such as a checkout or an onboarding wizard.
 *
 *   const [step, setStep] = React.useState(1);
 *   <Stepper value={step} onValueChange={setStep}>
 *     <StepperItem title="Account" description="Email and password" />
 *     <StepperItem title="Workspace" />
 *     <StepperItem title="Invite" optional />
 *   </Stepper>
 *
 * Steps are numbered from 1 in order. Finished steps fill in and their number turns into a
 * check that draws itself; the line to the next step fills as you pass it, and the current
 * step wears a soft ring. With `onValueChange`, finished steps become buttons, so people can
 * go back; pass `linear={false}` to let them jump ahead too. Vertical steppers put each
 * step's content under its title.
 *
 * Steps can hold sub-steps, for longer flows grouped into chapters:
 *
 *   <Stepper variant="chapters" value={2} substep={1}>
 *     <StepperItem title="Details" substeps={["Your name", "Contact"]} />
 *     <StepperItem title="Preferences" substeps={["Language", "Notifications", "Privacy"]} />
 *     <StepperItem title="Payment" />
 *   </Stepper>
 *
 * `variant` picks the layout:
 * - `circles` (default): numbered circles joined by lines.
 * - `sections`: one bar per step, filling as its sub-steps pass.
 * - `chapters`: a segment per sub-step; the current chapter widens to show its title.
 * - `momentum`: checks behind, a pill for the current step, dots ahead that fade with distance.
 * - `glide`: like momentum, with the current step's sub-steps as dots inside its pill.
 * - `metro`: one line with a stop per sub-step and a tick between steps.
 *
 * Every layout also comes vertical (`orientation="vertical"`), with room to name each step
 * and sub-step: a sidebar for a long form, for example.
 */

type StepState = "complete" | "current" | "upcoming" | "error";

type StepperContextValue = {
  value: number;
  count: number;
  orientation: "horizontal" | "vertical";
  linear: boolean;
  onValueChange?: (step: number, substep: number) => void;
};

const StepperContext = React.createContext<StepperContextValue | null>(null);
const StepContext = React.createContext<{ step: number; state: StepState } | null>(null);

function useStepper() {
  const context = React.useContext(StepperContext);
  if (!context) throw new Error("StepperItem must be used inside a Stepper.");
  return context;
}

type StepperVariant = "circles" | "sections" | "chapters" | "momentum" | "glide" | "metro";

type StepperProps = Omit<React.ComponentProps<"ol">, "onChange"> & {
  /** The current step, from 1. A value past the last step marks every step complete. */
  value: number;
  /** The layout. Every layout but `circles` shows sub-steps. Defaults to `circles`. */
  variant?: StepperVariant;
  /** The current sub-step of the current step, from 1. Defaults to 1. */
  substep?: number;
  /**
   * Makes steps buttons that go to that step. Layouts that show sub-steps also make earlier
   * sub-steps buttons, and pass the sub-step (from 1) as the second argument.
   */
  onValueChange?: (step: number, substep: number) => void;
  orientation?: "horizontal" | "vertical";
  /** Only allow going back to finished steps, not ahead. Defaults to true. */
  linear?: boolean;
};

function Stepper({
  value,
  variant = "circles",
  substep = 1,
  onValueChange,
  orientation = "horizontal",
  linear = true,
  className,
  children,
  ...props
}: StepperProps) {
  const items = React.Children.toArray(children).filter(React.isValidElement);
  if (variant !== "circles") {
    const steps = items.map((item, index): StepData => {
      const itemProps = item.props as StepperItemProps;
      const substeps = itemProps.substeps?.length ? itemProps.substeps : [itemProps.title];
      const number = index + 1;
      const base: StepState =
        number < value ? "complete" : number === value ? "current" : "upcoming";
      return {
        number,
        title: itemProps.title,
        substeps,
        explicit: !!itemProps.substeps?.length,
        state: itemProps.error ? "error" : base,
        progress: base,
        // Sub-steps passed: all of a finished step, those before the current one here.
        done:
          base === "complete"
            ? substeps.length
            : base === "current"
              ? Math.min(Math.max(substep, 1), substeps.length) - 1
              : 0,
        reachable:
          !!onValueChange &&
          !itemProps.disabled &&
          base !== "current" &&
          (!linear || number < value),
        canVisit: (sub) => {
          if (!onValueChange || itemProps.disabled) return false;
          if (base !== "current") return !linear || number < value;
          // In the current step: the sub-steps already passed, or any other when not linear.
          const here = Math.min(Math.max(substep, 1), substeps.length) - 1;
          return sub !== here && (sub < here || !linear);
        },
      };
    });
    const vertical = orientation === "vertical";
    const Layout = layouts[variant][vertical ? "vertical" : "horizontal"];
    return (
      <ol
        data-slot="stepper"
        data-variant={variant}
        data-orientation={orientation}
        aria-label={props["aria-label"] ?? "Progress"}
        className={cn("@container flex w-full", vertical && "flex-col", className)}
        {...props}
      >
        <Layout steps={steps} go={(step, sub = 1) => onValueChange?.(step, sub)} />
      </ol>
    );
  }
  return (
    <StepperContext.Provider
      value={{ value, count: items.length, orientation, linear, onValueChange }}
    >
      <ol
        data-slot="stepper"
        data-orientation={orientation}
        aria-label={props["aria-label"] ?? "Progress"}
        className={cn(
          "flex",
          orientation === "horizontal" ? "w-full items-start" : "flex-col",
          className,
        )}
        {...props}
      >
        {items.map((item, index) => (
          <StepContext.Provider
            // biome-ignore lint/suspicious/noArrayIndexKey: steps are positional by design
            key={index}
            value={{
              step: index + 1,
              state: index + 1 < value ? "complete" : index + 1 === value ? "current" : "upcoming",
            }}
          >
            {item}
          </StepContext.Provider>
        ))}
      </ol>
    </StepperContext.Provider>
  );
}

type StepperItemProps = Omit<React.ComponentProps<"li">, "title"> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Adds "Optional" under the title. */
  optional?: boolean;
  /** Marks the step as having a problem, e.g. a form error on that page. */
  error?: boolean;
  /** Replaces the number. */
  icon?: React.ReactNode;
  disabled?: boolean;
  /** Labels of the step's sub-steps, shown by every layout but `circles`. */
  substeps?: React.ReactNode[];
};

function StepperItem({
  title,
  description,
  optional,
  error,
  icon,
  disabled,
  substeps: _substeps,
  className,
  children,
  ...props
}: StepperItemProps) {
  const { value, count, orientation, linear, onValueChange } = useStepper();
  const step = React.useContext(StepContext);
  if (!step) throw new Error("StepperItem must be used inside a Stepper.");
  const state: StepState = error ? "error" : step.state;
  const last = step.step === count;
  const vertical = orientation === "vertical";
  const reachable =
    !!onValueChange && !disabled && step.state !== "current" && (!linear || step.step < value);

  const labels = (
    <span
      className={cn(
        "flex min-w-0 flex-col",
        vertical ? "pt-0.5 text-left" : "mt-2 items-center px-1 text-center",
      )}
    >
      <span
        className={cn(
          "text-sm font-medium transition-colors duration-(--duration-base)",
          state === "upcoming" ? "text-muted-foreground" : "text-foreground",
          state === "error" && "text-destructive",
        )}
      >
        {title}
      </span>
      {(description || optional) && (
        <span className="text-xs text-muted-foreground">
          {description}
          {description && optional && " · "}
          {optional && "Optional"}
        </span>
      )}
    </span>
  );

  const indicator = <StepIndicator state={state} number={step.step} icon={icon} />;
  const stateLabel =
    state === "complete"
      ? "completed"
      : state === "current"
        ? "current"
        : state === "error"
          ? "has an error"
          : "not started";

  const head = reachable ? (
    <button
      type="button"
      onClick={() => onValueChange?.(step.step, 1)}
      className={cn(
        "group/step-button flex cursor-pointer rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        vertical ? "items-start gap-3 text-left" : "flex-col items-center",
      )}
    >
      {indicator}
      {labels}
      <span className="sr-only">, {stateLabel}</span>
    </button>
  ) : (
    <div
      className={cn(
        "flex",
        vertical ? "items-start gap-3" : "flex-col items-center",
        disabled && "opacity-50",
      )}
    >
      {indicator}
      {labels}
      <span className="sr-only">, {stateLabel}</span>
    </div>
  );

  return (
    <li
      data-slot="stepper-item"
      data-state={state}
      aria-current={step.state === "current" ? "step" : undefined}
      className={cn(
        "relative",
        vertical ? "pb-8 last:pb-0" : "flex flex-1 flex-col items-center",
        className,
      )}
      {...props}
    >
      {vertical ? (
        <>
          {!last && (
            <Connector
              filled={step.step < value}
              orientation="vertical"
              className="absolute top-10 bottom-2 left-4 -translate-x-1/2"
            />
          )}
          {head}
          {children && <div className="mt-3 pl-11">{children}</div>}
        </>
      ) : (
        <>
          {!last && (
            <Connector
              filled={step.step < value}
              orientation="horizontal"
              className="absolute top-4 right-[calc(-50%+1.5rem)] left-[calc(50%+1.5rem)] -translate-y-1/2"
            />
          )}
          {head}
        </>
      )}
    </li>
  );
}

/** The line between two steps, which fills from the finished side. */
function Connector({
  filled,
  orientation,
  className,
}: {
  filled: boolean;
  orientation: "horizontal" | "vertical";
  className?: string;
}) {
  const reduced = useReducedMotionConfig();
  const horizontal = orientation === "horizontal";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "overflow-hidden rounded-full bg-border",
        horizontal ? "h-0.5" : "w-0.5",
        className,
      )}
    >
      <motion.span
        className={cn("block size-full bg-primary", horizontal ? "origin-left" : "origin-top")}
        initial={false}
        animate={horizontal ? { scaleX: filled ? 1 : 0 } : { scaleY: filled ? 1 : 0 }}
        transition={reduced ? { duration: 0 } : { duration: duration.slow, ease: ease.smooth }}
      />
    </span>
  );
}

function StepIndicator({
  state,
  number,
  icon,
}: {
  state: StepState;
  number: number;
  icon?: React.ReactNode;
}) {
  const reduced = useReducedMotionConfig();
  return (
    <span
      className={cn(
        "relative z-[1] flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-medium tabular-nums [&_svg]:size-4",
        "transition-[background-color,border-color,color,box-shadow] duration-(--duration-base) ease-(--ease-smooth)",
        state === "complete" && "border-primary bg-primary text-primary-foreground",
        state === "current" &&
          "border-primary bg-surface text-primary shadow-[0_0_0_4px] shadow-primary/15",
        state === "upcoming" &&
          "border-border bg-surface text-muted-foreground group-hover/step-button:border-ring",
        state === "error" && "border-destructive bg-destructive/10 text-destructive",
        "group-hover/step-button:shadow-[0_0_0_4px] group-hover/step-button:shadow-primary/10",
      )}
    >
      {state === "complete" ? (
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.25}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduced ? false : { scale: 0.6 }}
          animate={{ scale: 1 }}
          transition={spring.bouncy}
        >
          <motion.path
            d="m3.5 8.5 3 3 6-7"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: duration.base, ease: ease.smooth, delay: 0.05 }}
          />
        </motion.svg>
      ) : state === "error" ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.25}
          strokeLinecap="round"
        >
          <path d="M8 4.5v4.5M8 11.5h.01" />
        </svg>
      ) : (
        (icon ?? number)
      )}
    </span>
  );
}

/* ------------------------------------------------------------------------------------------
 * Layouts with sub-steps. Stepper reads each StepperItem's props and hands them over as data.
 * ---------------------------------------------------------------------------------------- */

type StepData = {
  number: number;
  title: React.ReactNode;
  /** Sub-step labels; a step without any has one, its title. */
  substeps: React.ReactNode[];
  /** Whether the step was given sub-steps, rather than standing in for one itself. */
  explicit: boolean;
  /** What to show: an error wins over progress. */
  state: StepState;
  /** Where the step is in the flow, ignoring errors. */
  progress: Exclude<StepState, "error">;
  /** How many sub-steps are finished. */
  done: number;
  /** The step as a whole can be visited (it goes to its first sub-step). */
  reachable: boolean;
  /** A sub-step (from 0) can be visited. */
  canVisit: (sub: number) => boolean;
};

type Go = (step: number, substep?: number) => void;
type LayoutProps = { steps: StepData[]; go: Go };

/** Row height in the vertical metro line, in pixels; its line is measured in rows. */
const ROW = 28;

const fill = (state: StepState) => (state === "error" ? "bg-destructive" : "bg-primary");

/** The current sub-step's label and position, e.g. "Notifications 2/3". */
function SubstepLabel({ step, className }: { step: StepData; className?: string }) {
  const reduced = useReducedMotionConfig();
  const index = Math.min(step.done, step.substeps.length - 1);
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={`${step.number}-${index}`}
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
        transition={spring.snappy}
        className={cn("inline-flex items-baseline gap-1.5 whitespace-nowrap", className)}
      >
        <span>{step.substeps[index]}</span>
        {/* A step without sub-steps has no "1/1" to show. */}
        {step.explicit && (
          <span className="tabular-nums opacity-70">
            {index + 1}/{step.substeps.length}
          </span>
        )}
      </motion.span>
    </AnimatePresence>
  );
}

/** What a screen reader hears for a step, since the layouts show only part of it. */
function StepStatus({ step, count }: { step: StepData; count: number }) {
  const index = Math.min(step.done, step.substeps.length - 1);
  return (
    <span className="sr-only">
      Step {step.number} of {count}: {step.title},{" "}
      {step.state === "error"
        ? "has an error"
        : step.progress === "complete"
          ? "completed"
          : step.progress === "current"
            ? "current"
            : "not started"}
      {step.progress === "current" && step.substeps.length > 1 && (
        <>
          , {step.substeps[index]} ({index + 1} of {step.substeps.length})
        </>
      )}
    </span>
  );
}

/** A finished or reachable step's hit area: a button when it can be visited, else a span. */
function StepTarget({
  step,
  go,
  className,
  children,
}: {
  step: StepData;
  go: Go;
  className?: string;
  children: React.ReactNode;
}) {
  if (!step.reachable) return <span className={className}>{children}</span>;
  return (
    <button
      type="button"
      onClick={() => go(step.number)}
      className={cn(
        "cursor-pointer rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "[&:hover_[data-bar]]:opacity-80",
        className,
      )}
    >
      {children}
    </button>
  );
}

/**
 * A sub-step's hit area: a button when it can be visited, else a span. `named` says the
 * children already show the sub-step's name; otherwise it's added for screen readers.
 */
function SubTarget({
  step,
  sub,
  go,
  named = false,
  className,
  style,
  children,
}: {
  step: StepData;
  sub: number;
  go: Go;
  named?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  if (!step.canVisit(sub)) {
    return (
      <span aria-hidden={named ? undefined : true} className={className} style={style}>
        {children}
      </span>
    );
  }
  return (
    <button
      type="button"
      data-substep-target=""
      onClick={() => go(step.number, sub + 1)}
      style={style}
      className={cn(
        "group/sub cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      {children}
      {!named && <span className="sr-only">Go to {step.substeps[sub]}</span>}
    </button>
  );
}

function Check({ className }: { className?: string }) {
  const reduced = useReducedMotionConfig();
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <motion.path
        d="m3.5 8.5 3 3 6-7"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: duration.base, ease: ease.smooth }}
      />
    </svg>
  );
}

/** A track that fills from the left to `amount` (0–1). */
function Bar({
  amount,
  state,
  vertical = false,
  className,
}: {
  amount: number;
  state: StepState;
  /** Fill from the top instead of the left. */
  vertical?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotionConfig();
  return (
    <span
      data-bar
      className={cn(
        "block overflow-hidden rounded-full bg-muted",
        vertical ? "w-1.5" : "h-1.5",
        className,
      )}
    >
      <motion.span
        className={cn(
          "block size-full rounded-full",
          vertical ? "origin-top" : "origin-left",
          fill(state),
        )}
        initial={false}
        animate={vertical ? { scaleY: amount } : { scaleX: amount }}
        transition={reduced ? { duration: 0 } : { duration: duration.slow, ease: ease.smooth }}
      />
    </span>
  );
}

const itemAria = (step: StepData) => ({
  "data-state": step.state,
  "aria-current": step.progress === "current" ? ("step" as const) : undefined,
});

/** One bar per step; the current one fills as its sub-steps pass, titled above, labelled below. */
function SectionsLayout({ steps, go }: LayoutProps) {
  return (
    <>
      {steps.map((step) => {
        const current = step.progress === "current";
        return (
          <li key={step.number} {...itemAria(step)} className="group/step min-w-0 flex-1 px-1">
            <StepTarget step={step} go={go} className="block w-full">
              <span
                className={cn(
                  "block h-6 truncate text-sm font-medium transition-opacity duration-(--duration-base)",
                  // Other steps' titles show while you hover or focus them.
                  current
                    ? "opacity-100"
                    : "opacity-0 group-focus-within/step:opacity-60 group-hover/step:opacity-60",
                  step.state === "error" && "text-destructive opacity-100",
                )}
              >
                {step.title}
              </span>
              <StepStatus step={step} count={steps.length} />
            </StepTarget>
            <span className="relative block">
              <Bar
                state={step.state}
                amount={
                  step.progress === "complete"
                    ? 1
                    : current
                      ? (step.done + 1) / step.substeps.length
                      : 0
                }
              />
              {/* The bar splits into a slice per sub-step, each a target once passed. */}
              {step.explicit && (
                <span className="absolute inset-x-0 -inset-y-2 flex">
                  {step.substeps.map((_, sub) => (
                    <SubTarget
                      // biome-ignore lint/suspicious/noArrayIndexKey: sub-steps are positional
                      key={sub}
                      step={step}
                      sub={sub}
                      go={go}
                      className="relative flex-1 rounded-sm after:absolute after:inset-x-0 after:top-1/2 after:h-1.5 after:-translate-y-1/2 after:rounded-full hover:after:bg-foreground/15"
                    />
                  ))}
                </span>
              )}
            </span>
            <span className="mt-1.5 block h-5 text-xs text-muted-foreground">
              {current && step.explicit && <SubstepLabel step={step} />}
            </span>
          </li>
        );
      })}
    </>
  );
}

/** A segment per sub-step. The current chapter widens to make room for its title and label. */
function ChaptersLayout({ steps, go }: LayoutProps) {
  const reduced = useReducedMotionConfig();
  return (
    <>
      {steps.map((step) => {
        const current = step.progress === "current";
        return (
          <motion.li
            key={step.number}
            {...itemAria(step)}
            className="min-w-0 basis-0 px-1"
            initial={false}
            animate={{ flexGrow: current ? Math.max(2.5, step.substeps.length) : 1 }}
            transition={reduced ? { duration: 0 } : spring.smooth}
          >
            <StepTarget step={step} go={go} className="block w-full">
              <span className="flex h-6 items-center gap-2 overflow-hidden text-sm whitespace-nowrap">
                {step.state === "error" ? (
                  <span className="font-medium text-destructive">!</span>
                ) : step.progress === "complete" ? (
                  <Check className="size-3.5 text-primary" />
                ) : (
                  <span
                    className={cn(
                      "tabular-nums",
                      current ? "font-medium text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {step.number}
                  </span>
                )}
                {(current || step.state === "error") && (
                  <motion.span
                    initial={reduced ? false : { opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={spring.snappy}
                    className={cn(
                      "truncate font-medium",
                      step.state === "error" && "text-destructive",
                    )}
                  >
                    {step.title}
                  </motion.span>
                )}
              </span>
              <StepStatus step={step} count={steps.length} />
            </StepTarget>
            <span className="flex gap-1">
              {step.substeps.map((_, sub) => (
                <SubTarget
                  // biome-ignore lint/suspicious/noArrayIndexKey: sub-steps are positional
                  key={sub}
                  step={step}
                  sub={sub}
                  go={go}
                  className="-my-2 block min-w-1 flex-1 rounded-sm py-2"
                >
                  <Bar
                    className="transition-opacity group-hover/sub:opacity-70"
                    state={step.state}
                    amount={sub <= step.done && step.progress !== "upcoming" ? 1 : 0}
                  />
                </SubTarget>
              ))}
            </span>
            <span className="mt-1.5 block h-5 overflow-hidden text-xs text-muted-foreground">
              {current && step.explicit && <SubstepLabel step={step} />}
            </span>
          </motion.li>
        );
      })}
    </>
  );
}

/** A line between two markers, solid once the flow has passed it. */
function Link({
  passed,
  faint,
  glide = false,
}: {
  passed: boolean;
  faint?: boolean;
  /** Stretch and slide with the glide spring as neighbours move. */
  glide?: boolean;
}) {
  const reduced = useReducedMotionConfig();
  return (
    <motion.span
      aria-hidden="true"
      layout={glide && !reduced}
      transition={glideSpring}
      className={cn(
        "h-0.5 min-w-2 flex-1 rounded-full transition-colors duration-(--duration-slow) @sm:min-w-4 [li[aria-current]>&]:w-3 [li[aria-current]>&]:flex-none @sm:[li[aria-current]>&]:w-6",
        passed ? "bg-primary" : faint ? "bg-border/60" : "bg-border",
      )}
    />
  );
}

/**
 * The glide between steps: quick, with a touch of overshoot (about 6%) so the pill settles
 * into place instead of stopping dead. Everything that moves with it shares this spring.
 */
const glideSpring = { type: "spring", stiffness: 300, damping: 22, mass: 0.9 } as const;

/** False on the first render, so markers only pop in when a step changes, not on load. */
function useSettled() {
  const [settled, setSettled] = React.useState(false);
  React.useEffect(() => setSettled(true), []);
  return settled;
}

/** Pops its child in with a little bounce, once the stepper has settled. */
function PopIn({ pop, children }: { pop: boolean; children: React.ReactNode }) {
  const reduced = useReducedMotionConfig();
  return (
    <motion.span
      className="flex"
      initial={pop && !reduced ? { scale: 0.4, opacity: 0 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={spring.bouncy}
    >
      {children}
    </motion.span>
  );
}

function DoneMarker({ step, className }: { step: StepData; className?: string }) {
  return (
    <span
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-full text-primary-foreground @sm:size-7 [&_svg]:size-3.5",
        step.state === "error" ? "bg-destructive text-white" : "bg-primary",
        className,
      )}
    >
      {step.state === "error" ? <span className="text-sm font-semibold">!</span> : <Check />}
    </span>
  );
}

/** The current step as a pill that moves along as the flow advances. */
function Pill({ children, state }: { children: React.ReactNode; state: StepState }) {
  const reduced = useReducedMotionConfig();
  return (
    <motion.span
      layoutId="stepper-pill"
      // Size and position both animate, so a longer label stretches the pill mid-glide.
      layout={!reduced}
      transition={glideSpring}
      // An inline radius lets Motion keep the ends round while the pill stretches.
      style={{ borderRadius: 9999 }}
      className={cn(
        "flex h-8 shrink-0 items-center px-3 text-xs font-medium shadow-sm @sm:h-10 @sm:px-4 @sm:text-sm",
        state === "error" ? "bg-destructive text-white" : "bg-primary text-primary-foreground",
      )}
    >
      {/* Counter-scaled, so the text doesn't stretch with the pill. */}
      <motion.span
        layout={reduced ? false : "position"}
        transition={glideSpring}
        className="flex items-center gap-2"
      >
        {children}
      </motion.span>
    </motion.span>
  );
}

/** The current step's sub-steps as dots in its pill; the current one stretches into a dash. */
function PillDots({ step, go }: { step: StepData; go: Go }) {
  if (step.substeps.length < 2) return null;
  return (
    <span className="flex items-center gap-0.5">
      {step.substeps.map((_, sub) => (
        <SubTarget
          // biome-ignore lint/suspicious/noArrayIndexKey: sub-steps are positional
          key={sub}
          step={step}
          sub={sub}
          go={go}
          className="-my-2 flex items-center px-0.5 py-2"
        >
          <motion.span
            layout
            transition={spring.snappy}
            className={cn(
              "block h-1.5 rounded-full bg-current transition-opacity group-hover/sub:opacity-100",
              sub === step.done ? "w-4" : "w-1.5",
              sub < step.done ? "opacity-80" : sub === step.done ? "" : "opacity-40",
            )}
          />
        </SubTarget>
      ))}
    </span>
  );
}

/** Checks behind, a pill for the current step, and dots ahead that shrink with distance. */
function MomentumLayout({ steps, go }: LayoutProps) {
  const currentIndex = steps.findIndex((step) => step.progress === "current");
  const group = React.useId();
  return (
    <LayoutGroup id={group}>
      {steps.map((step, index) => {
        const distance = index - currentIndex;
        return (
          <li
            key={step.number}
            {...itemAria(step)}
            className={cn(
              "flex min-w-0 items-center",
              // The current step sizes to its pill; the others share what's left.
              step.progress === "current" ? "flex-none" : index > 0 && "flex-1",
            )}
          >
            {index > 0 && <Link passed={step.progress !== "upcoming"} faint={distance > 1} />}
            {step.progress === "complete" ? (
              <StepTarget step={step} go={go} className="rounded-full">
                <DoneMarker step={step} />
                <StepStatus step={step} count={steps.length} />
              </StepTarget>
            ) : step.progress === "current" ? (
              <Pill state={step.state}>
                {/* The pill counts steps, so the sub-step count is dropped here. */}
                <SubstepLabel
                  step={step}
                  className={cn(step.explicit && "[&>span:last-child]:hidden")}
                />
                <span className="tabular-nums opacity-70">
                  {step.number}/{steps.length}
                </span>
                <StepStatus step={step} count={steps.length} />
              </Pill>
            ) : (
              <StepTarget step={step} go={go} className="rounded-full">
                <span className="flex size-5 shrink-0 items-center justify-center @sm:size-7">
                  <span
                    className="rounded-full bg-muted-foreground transition-all duration-(--duration-slow)"
                    style={{
                      width: Math.max(4, 12 - distance * 2),
                      height: Math.max(4, 12 - distance * 2),
                      opacity: Math.max(0.35, 1 - distance * 0.15),
                    }}
                  />
                </span>
                <StepStatus step={step} count={steps.length} />
              </StepTarget>
            )}
          </li>
        );
      })}
    </LayoutGroup>
  );
}

/** Momentum with the current step's title beside its pill and its sub-steps as dots inside. */
function GlideLayout({ steps, go }: LayoutProps) {
  const group = React.useId();
  const reduced = useReducedMotionConfig();
  const settled = useSettled();
  // Everything slides with the pill, on the same spring, rather than jumping into place.
  const glide = reduced ? false : ("position" as const);
  return (
    <LayoutGroup id={group}>
      {steps.map((step, index) => (
        <li
          key={step.number}
          {...itemAria(step)}
          className={cn(
            "flex min-w-0 items-center",
            step.progress === "current" ? "flex-none" : index > 0 && "flex-1",
          )}
        >
          {index > 0 && <Link passed={step.progress !== "upcoming"} glide />}
          {step.progress === "complete" ? (
            <motion.span layout={glide} transition={glideSpring} className="flex">
              <StepTarget step={step} go={go} className="rounded-full">
                <PopIn pop={settled}>
                  <DoneMarker step={step} />
                </PopIn>
                <StepStatus step={step} count={steps.length} />
              </StepTarget>
            </motion.span>
          ) : step.progress === "current" ? (
            <motion.span
              layout={glide}
              transition={glideSpring}
              className="flex min-w-0 items-center gap-3 pl-1 @sm:pl-3"
            >
              {/* Beside the pill only when the pill shows a sub-step, and there's room. */}
              {step.explicit && (
                <motion.span
                  initial={settled && !reduced ? { opacity: 0, x: -6 } : false}
                  animate={{ opacity: 1, x: 0 }}
                  transition={glideSpring}
                  className={cn(
                    "hidden truncate text-sm font-medium @xl:inline",
                    step.state === "error" && "text-destructive",
                  )}
                >
                  {step.title}
                </motion.span>
              )}
              <Pill state={step.state}>
                <PillDots step={step} go={go} />
                <SubstepLabel
                  step={step}
                  // Narrow, keep just the count, unless the name is all there is.
                  className={cn(
                    step.explicit && "[&>span:first-child]:hidden @sm:[&>span:first-child]:inline",
                  )}
                />
                <StepStatus step={step} count={steps.length} />
              </Pill>
            </motion.span>
          ) : (
            <motion.span layout={glide} transition={glideSpring} className="flex">
              <StepTarget step={step} go={go} className="rounded-full">
                <PopIn pop={settled}>
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full border bg-surface @sm:size-8">
                    <span className="size-2 rounded-full bg-muted-foreground/60" />
                  </span>
                </PopIn>
                <StepStatus step={step} count={steps.length} />
              </StepTarget>
            </motion.span>
          )}
        </li>
      ))}
    </LayoutGroup>
  );
}

/** One line for the whole flow: a stop per sub-step, a tick between steps, titles above. */
function MetroLayout({ steps, go }: LayoutProps) {
  const reduced = useReducedMotionConfig();
  return (
    <>
      {steps.map((step, index) => {
        const current = step.progress === "current";
        const count = step.substeps.length;
        // Stops sit in the middle of equal slices of the step's stretch of line.
        const at = (sub: number) => `${((sub + 0.5) / count) * 100}%`;
        const filled = step.progress === "complete" ? 1 : current ? (step.done + 0.5) / count : 0;
        return (
          <li
            key={step.number}
            {...itemAria(step)}
            className="relative min-w-0"
            // A little extra room, so a step with one stop still fits its title.
            style={{ flexGrow: count + 1, flexBasis: 0 }}
          >
            <StepTarget step={step} go={go} className="block w-full">
              <span
                className={cn(
                  "flex h-6 items-center gap-1.5 overflow-hidden pl-2 text-sm whitespace-nowrap",
                  // The last step has the least room: line its title up with the end instead.
                  index === steps.length - 1 &&
                    step.progress !== "complete" &&
                    "justify-end pr-0.5",
                )}
              >
                {step.progress === "complete" && step.state !== "error" ? (
                  <Check className="size-3.5 shrink-0 text-primary" />
                ) : (
                  <span
                    className={cn(
                      "truncate",
                      current ? "font-medium text-foreground" : "text-muted-foreground",
                      step.state === "error" && "font-medium text-destructive",
                    )}
                  >
                    {step.title}
                  </span>
                )}
              </span>
              <StepStatus step={step} count={steps.length} />
            </StepTarget>
            <span className="relative block h-5">
              {/* The tick that starts this step, and one to end the line. */}
              <span
                aria-hidden="true"
                className="absolute top-1/2 left-0 h-3 w-0.5 -translate-y-1/2 rounded-full bg-foreground/70"
              />
              {index === steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 right-0 h-3 w-0.5 -translate-y-1/2 rounded-full bg-border"
                />
              )}
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-border"
              />
              <motion.span
                aria-hidden="true"
                className={cn(
                  "absolute inset-x-0 top-1/2 h-0.5 origin-left -translate-y-1/2",
                  fill(step.state),
                )}
                initial={false}
                animate={{ scaleX: filled }}
                transition={
                  reduced ? { duration: 0 } : { duration: duration.slow, ease: ease.smooth }
                }
              />
              {step.substeps.map((_, sub) => (
                <SubTarget
                  // biome-ignore lint/suspicious/noArrayIndexKey: sub-steps are positional
                  key={sub}
                  step={step}
                  sub={sub}
                  go={go}
                  className="absolute top-1/2 flex size-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                  style={{ left: at(sub) }}
                >
                  <Stop
                    passed={step.progress === "complete" || (current && sub < step.done)}
                    here={current && sub === step.done}
                    state={step.state}
                    className="group-hover/sub:scale-125"
                  />
                </SubTarget>
              ))}
            </span>
            <span className="relative block h-5 text-xs text-muted-foreground">
              {current && step.explicit && (
                <span
                  className="absolute top-0.5 -translate-x-1/2"
                  style={{ left: at(Math.min(step.done, count - 1)) }}
                >
                  <SubstepLabel step={step} />
                </span>
              )}
            </span>
          </li>
        );
      })}
    </>
  );
}

/** A stop on the metro line: filled once passed, a ring where you are, hollow ahead. */
function Stop({
  passed,
  here,
  state,
  className,
  style,
}: {
  passed: boolean;
  here: boolean;
  state: StepState;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      className={cn(
        "relative rounded-full transition-all duration-(--duration-base)",
        here
          ? cn(
              "size-3.5 border-2 bg-surface",
              state === "error" ? "border-destructive" : "border-primary",
            )
          : passed
            ? cn("size-2", fill(state))
            : "size-2.5 border-[1.5px] border-muted-foreground/60 bg-surface",
        className,
      )}
      style={style}
    >
      {here && <span className={cn("absolute inset-0.5 rounded-full", fill(state))} />}
    </span>
  );
}

/* Vertical layouts. There's room for every title and sub-step name, so they all show. */

function titleClass(step: StepData) {
  return cn(
    "truncate text-sm",
    step.progress === "current" ? "font-medium text-foreground" : "text-muted-foreground",
    step.state === "error" && "font-medium text-destructive",
  );
}

/** A bar down the side of each step, filling as its sub-steps pass. */
function SectionsVertical({ steps, go }: LayoutProps) {
  return (
    <>
      {steps.map((step) => {
        const current = step.progress === "current";
        return (
          <li key={step.number} {...itemAria(step)} className="flex min-h-14 gap-3 pb-2 last:pb-0">
            <span className="relative flex shrink-0">
              <Bar
                vertical
                className="self-stretch"
                state={step.state}
                amount={
                  step.progress === "complete"
                    ? 1
                    : current
                      ? (step.done + 1) / step.substeps.length
                      : 0
                }
              />
              {step.explicit && (
                <span className="absolute inset-y-0 -inset-x-2 flex flex-col">
                  {step.substeps.map((_, sub) => (
                    <SubTarget
                      // biome-ignore lint/suspicious/noArrayIndexKey: sub-steps are positional
                      key={sub}
                      step={step}
                      sub={sub}
                      go={go}
                      className="relative flex-1 rounded-sm after:absolute after:inset-y-0 after:left-1/2 after:w-1.5 after:-translate-x-1/2 after:rounded-full hover:after:bg-foreground/15"
                    />
                  ))}
                </span>
              )}
            </span>
            <span className="grid min-w-0 content-start gap-0.5 py-0.5">
              <StepTarget step={step} go={go} className="min-w-0">
                <span className={cn("block", titleClass(step))}>{step.title}</span>
                <StepStatus step={step} count={steps.length} />
              </StepTarget>
              <span className="h-5 text-xs text-muted-foreground">
                {current && step.explicit && <SubstepLabel step={step} />}
                {step.progress === "complete" &&
                  step.explicit &&
                  `${step.substeps.length} of ${step.substeps.length}`}
              </span>
            </span>
          </li>
        );
      })}
    </>
  );
}

/** A segment per sub-step down the side; the current chapter opens to list its sub-steps. */
function ChaptersVertical({ steps, go }: LayoutProps) {
  const reduced = useReducedMotionConfig();
  return (
    <>
      {steps.map((step) => {
        const current = step.progress === "current";
        const open = current && step.explicit;
        return (
          <li key={step.number} {...itemAria(step)} className="flex gap-3 pb-3 last:pb-0">
            {/* Closed, the segments share the title's height; open, each lines up with its name. */}
            <span
              className={cn(
                "flex w-1.5 shrink-0 flex-col",
                open ? "gap-1 pt-7" : "h-6 gap-0.5 py-0.5",
              )}
            >
              {step.substeps.map((_, sub) => (
                <SubTarget
                  // biome-ignore lint/suspicious/noArrayIndexKey: sub-steps are positional
                  key={sub}
                  // Open, the names beside the segments are the targets.
                  step={open ? { ...step, canVisit: () => false } : step}
                  sub={sub}
                  go={go}
                  className={cn("-mx-2 flex px-2", open ? "h-6" : "min-h-0 flex-1")}
                >
                  <Bar
                    vertical
                    className="h-full transition-opacity group-hover/sub:opacity-70"
                    state={step.state}
                    amount={sub <= step.done && step.progress !== "upcoming" ? 1 : 0}
                  />
                </SubTarget>
              ))}
            </span>
            <span className="min-w-0 flex-1">
              <StepTarget step={step} go={go} className="flex h-6 max-w-full items-center gap-2">
                {step.state === "error" ? (
                  <span className="text-sm font-medium text-destructive">!</span>
                ) : step.progress === "complete" ? (
                  <Check className="size-3.5 shrink-0 text-primary" />
                ) : (
                  <span
                    className={cn(
                      "text-sm tabular-nums",
                      current ? "font-medium" : "text-muted-foreground",
                    )}
                  >
                    {step.number}
                  </span>
                )}
                <span className={titleClass(step)}>{step.title}</span>
                <StepStatus step={step} count={steps.length} />
              </StepTarget>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.span
                    key="substeps"
                    className="block overflow-hidden"
                    initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={spring.smooth}
                  >
                    <span className="grid justify-items-start gap-1 pt-1">
                      {step.substeps.map((label, sub) => (
                        <SubTarget
                          // biome-ignore lint/suspicious/noArrayIndexKey: sub-steps are positional
                          key={sub}
                          step={step}
                          sub={sub}
                          go={go}
                          named
                          className={cn(
                            "flex h-6 max-w-full items-center truncate rounded-md text-left text-sm transition-colors duration-(--duration-base)",
                            sub === step.done
                              ? "font-medium text-foreground"
                              : sub < step.done
                                ? "text-muted-foreground hover:text-foreground"
                                : "text-muted-foreground/70",
                          )}
                        >
                          {label}
                        </SubTarget>
                      ))}
                    </span>
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
          </li>
        );
      })}
    </>
  );
}

/** Momentum and glide, stacked: markers down a line, the pill travelling with the current step. */
function TrackVertical({ steps, go, glide = false }: LayoutProps & { glide?: boolean }) {
  const currentIndex = steps.findIndex((step) => step.progress === "current");
  const group = React.useId();
  const reduced = useReducedMotionConfig();
  const settled = useSettled();
  return (
    <LayoutGroup id={group}>
      {steps.map((step, index) => {
        const distance = index - currentIndex;
        const next = steps[index + 1];
        return (
          <motion.li
            key={step.number}
            {...itemAria(step)}
            // Rows slide on the glide spring as the pill's row opens under the current step.
            layout={reduced ? false : "position"}
            transition={glideSpring}
            className="flex flex-col"
          >
            <span className="flex min-h-7 min-w-0 items-center gap-3">
              {step.progress === "complete" ? (
                <StepTarget
                  step={step}
                  go={go}
                  className="flex min-w-0 items-center gap-3 rounded-full"
                >
                  <PopIn pop={settled}>
                    <DoneMarker step={step} className="size-7" />
                  </PopIn>
                  <span className={titleClass(step)}>{step.title}</span>
                  <StepStatus step={step} count={steps.length} />
                </StepTarget>
              ) : step.progress === "current" ? (
                <>
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full border-2 bg-surface text-xs font-medium tabular-nums shadow-[0_0_0_4px]",
                      step.state === "error"
                        ? "border-destructive text-destructive shadow-destructive/15"
                        : "border-primary text-primary shadow-primary/15",
                    )}
                  >
                    {step.state === "error" ? "!" : step.number}
                  </span>
                  <span className={titleClass(step)}>{step.title}</span>
                  {glide && !step.explicit && <StepStatus step={step} count={steps.length} />}
                </>
              ) : (
                <StepTarget
                  step={step}
                  go={go}
                  className="flex min-w-0 items-center gap-3 rounded-full"
                >
                  {glide ? (
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full border bg-surface">
                      <span className="size-2 rounded-full bg-muted-foreground/60" />
                    </span>
                  ) : (
                    <span className="flex size-7 shrink-0 items-center justify-center">
                      <span
                        className="rounded-full bg-muted-foreground transition-all duration-(--duration-slow)"
                        style={{
                          width: Math.max(4, 12 - distance * 2),
                          height: Math.max(4, 12 - distance * 2),
                          opacity: Math.max(0.35, 1 - distance * 0.15),
                        }}
                      />
                    </span>
                  )}
                  <span
                    className={titleClass(step)}
                    style={glide ? undefined : { opacity: Math.max(0.5, 1 - distance * 0.15) }}
                  >
                    {step.title}
                  </span>
                  <StepStatus step={step} count={steps.length} />
                </StepTarget>
              )}
            </span>
            {/* Under the current step, the pill holds its sub-step, with the line running past. */}
            {step.progress === "current" && (step.explicit || !glide) && (
              <span className="relative mt-1.5 ml-10 flex">
                {next && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1.5 -bottom-1 -left-[27px] w-0.5 rounded-full bg-border"
                  />
                )}
                <Pill state={step.state}>
                  {glide && <PillDots step={step} go={go} />}
                  {glide ? (
                    <SubstepLabel step={step} />
                  ) : (
                    <>
                      {step.explicit && (
                        <SubstepLabel step={step} className="[&>span:last-child]:hidden" />
                      )}
                      <span className="tabular-nums opacity-70">
                        {step.number}/{steps.length}
                      </span>
                    </>
                  )}
                  <StepStatus step={step} count={steps.length} />
                </Pill>
              </span>
            )}
            {next && (
              <span
                aria-hidden="true"
                className={cn(
                  "my-1 ml-[13px] h-4 w-0.5 rounded-full transition-colors duration-(--duration-slow)",
                  next.progress !== "upcoming" ? "bg-primary" : "bg-border",
                )}
              />
            )}
          </motion.li>
        );
      })}
    </LayoutGroup>
  );
}

function MomentumVertical(props: LayoutProps) {
  return <TrackVertical {...props} />;
}

function GlideVertical(props: LayoutProps) {
  return <TrackVertical {...props} glide />;
}

/** One line down the side: a tick and title per step, then a stop and name per sub-step. */
function MetroVertical({ steps, go }: LayoutProps) {
  const reduced = useReducedMotionConfig();
  return (
    <>
      {steps.map((step, index) => {
        const current = step.progress === "current";
        const first = index === 0;
        const last = index === steps.length - 1;
        // A step with sub-steps has a title row and a row per sub-step; one without has its
        // stop on the title row.
        const rows = step.explicit ? step.substeps.length + 1 : 1;
        const rowOf = (sub: number) => (step.explicit ? sub + 1 : 0);
        // The line runs from the first row's middle to the last row's, measured in pixels.
        const top = first ? ROW / 2 : 0;
        const length = rows * ROW - top - (last ? ROW / 2 : 0);
        const filled =
          step.progress === "complete"
            ? length
            : current
              ? (rowOf(Math.min(step.done, step.substeps.length - 1)) + 0.5) * ROW - top
              : 0;
        return (
          <li key={step.number} {...itemAria(step)} className="relative">
            <span
              aria-hidden="true"
              className="absolute left-2.5 w-0.5 -translate-x-1/2 bg-border"
              style={{ top, height: length }}
            />
            <motion.span
              aria-hidden="true"
              className={cn("absolute left-2.5 w-0.5 -translate-x-1/2", fill(step.state))}
              style={{ top }}
              initial={false}
              animate={{ height: Math.max(0, filled) }}
              transition={
                reduced ? { duration: 0 } : { duration: duration.slow, ease: ease.smooth }
              }
            />
            <StepTarget step={step} go={go} className="flex h-7 w-full items-center gap-3">
              <span className="relative flex w-5 shrink-0 justify-center">
                {step.explicit ? (
                  <span className="h-0.5 w-3 rounded-full bg-foreground/70" />
                ) : (
                  <Stop passed={step.progress === "complete"} here={current} state={step.state} />
                )}
              </span>
              {step.progress === "complete" && step.state !== "error" && (
                <Check className="-mr-1 size-3.5 shrink-0 text-primary" />
              )}
              <span className={cn(titleClass(step), step.explicit && "font-medium")}>
                {step.title}
              </span>
              <StepStatus step={step} count={steps.length} />
            </StepTarget>
            {step.explicit &&
              step.substeps.map((label, sub) => {
                const passed = step.progress === "complete" || (current && sub < step.done);
                const here = current && sub === step.done;
                return (
                  <SubTarget
                    // biome-ignore lint/suspicious/noArrayIndexKey: sub-steps are positional
                    key={sub}
                    step={step}
                    sub={sub}
                    go={go}
                    named
                    className="flex h-7 w-full items-center gap-3 rounded-md text-left"
                  >
                    <span className="relative flex w-5 shrink-0 justify-center">
                      <Stop
                        passed={passed}
                        here={here}
                        state={step.state}
                        className="group-hover/sub:scale-125"
                      />
                    </span>
                    <span
                      className={cn(
                        "truncate text-sm transition-colors duration-(--duration-base)",
                        here
                          ? "font-medium text-foreground"
                          : passed
                            ? "text-muted-foreground group-hover/sub:text-foreground"
                            : "text-muted-foreground/70",
                      )}
                    >
                      {label}
                    </span>
                  </SubTarget>
                );
              })}
          </li>
        );
      })}
    </>
  );
}

type Layout = (props: LayoutProps) => React.ReactNode;

const layouts: Record<
  Exclude<StepperVariant, "circles">,
  { horizontal: Layout; vertical: Layout }
> = {
  sections: { horizontal: SectionsLayout, vertical: SectionsVertical },
  chapters: { horizontal: ChaptersLayout, vertical: ChaptersVertical },
  momentum: { horizontal: MomentumLayout, vertical: MomentumVertical },
  glide: { horizontal: GlideLayout, vertical: GlideVertical },
  metro: { horizontal: MetroLayout, vertical: MetroVertical },
};

export {
  Stepper,
  StepperItem,
  type StepperItemProps,
  type StepperProps,
  type StepperVariant,
  type StepState,
};
