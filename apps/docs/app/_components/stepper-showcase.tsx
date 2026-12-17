"use client";

import { Button } from "@eira/ui/components/button";
import { Input } from "@eira/ui/components/input";
import { Label } from "@eira/ui/components/label";
import { Stepper, StepperItem, type StepperVariant } from "@eira/ui/components/stepper";
import { Switch } from "@eira/ui/components/switch";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const steps = [
  { title: "Account", body: "Name and work email." },
  { title: "Workspace", body: "Pick a name and a web address." },
  { title: "Invite", body: "Add teammates now or later." },
  { title: "Done", body: "Review everything, then finish." },
];

function Wizard() {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const reduced = useReducedMotionConfig();
  const go = (next: number) => {
    setDirection(Math.sign(next - step) || 1);
    setStep(next);
  };
  const current = steps[step - 1];
  const finished = step > steps.length;

  return (
    <div className="grid w-full gap-6">
      <Stepper value={step} onValueChange={go}>
        {steps.map((item) => (
          <StepperItem key={item.title} title={item.title} optional={item.title === "Invite"} />
        ))}
      </Stepper>
      <div className="relative min-h-20 overflow-hidden rounded-lg border bg-background p-4">
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            initial={reduced ? { opacity: 0 } : { opacity: 0, x: direction * 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, x: direction * -32 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="text-sm"
          >
            <p className="font-medium">
              {finished ? "All done" : `Step ${step} of ${steps.length}: ${current?.title}`}
            </p>
            <p className="mt-1 text-muted-foreground">
              {finished ? "Every step is complete. Go back to any of them." : current?.body}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex justify-between gap-2">
        <Button variant="outline" size="sm" disabled={step === 1} onClick={() => go(step - 1)}>
          Back
        </Button>
        {finished ? (
          <Button size="sm" variant="secondary" onClick={() => go(1)}>
            Start over
          </Button>
        ) : (
          <Button size="sm" onClick={() => go(step + 1)}>
            {step === steps.length ? "Finish" : "Continue"}
          </Button>
        )}
      </div>
    </div>
  );
}

function Vertical() {
  const [step, setStep] = useState(2);
  return (
    <Stepper value={step} onValueChange={setStep} orientation="vertical" className="w-full">
      <StepperItem title="Connect your repository" description="GitHub · eira-ui" />
      <StepperItem title="Configure the build" description="pnpm build">
        {step === 2 && (
          <div className="grid max-w-xs gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="output-dir">Output directory</Label>
              <Input id="output-dir" size="sm" defaultValue="apps/docs/out" />
            </div>
            <Button size="sm" className="justify-self-start" onClick={() => setStep(3)}>
              Save and continue
            </Button>
          </div>
        )}
      </StepperItem>
      <StepperItem title="Deploy" description="Preview, then production">
        {step === 3 && (
          <Button size="sm" onClick={() => setStep(4)}>
            Deploy now
          </Button>
        )}
        {step === 4 && (
          <Button size="sm" variant="outline" onClick={() => setStep(1)}>
            Start over
          </Button>
        )}
      </StepperItem>
    </Stepper>
  );
}

type SignupStep = { title: string; substeps?: string[] };

// Review has no sub-steps, to show a step that stands on its own.
const signup: SignupStep[] = [
  { title: "Details", substeps: ["Your name", "Contact"] },
  { title: "Preferences", substeps: ["Language", "Notifications", "Privacy"] },
  { title: "Payment", substeps: ["Plan", "Billing"] },
  { title: "Review" },
];

const hints: Record<string, string> = {
  "Your name": "First and last name, as you'd like to be addressed.",
  Contact: "An email address and, if you like, a phone number.",
  Language: "The language for menus, emails and dates.",
  Notifications: "Choose what we tell you about, and how.",
  Privacy: "Decide what other people can see on your profile.",
  Plan: "Pick the plan that fits. You can change it later.",
  Billing: "Card details and a billing address.",
  Review: "Check everything over before you finish.",
};

const countOf = (step: SignupStep | undefined) => step?.substeps?.length || 1;

/** Walks through every sub-step of the sign-up, then past the end. */
function useSignup() {
  const [position, setPosition] = useState({ step: 2, substep: 2 });
  const total = signup.length;
  const next = () =>
    setPosition(({ step, substep }) => {
      if (step > total) return { step, substep };
      return substep < countOf(signup[step - 1])
        ? { step, substep: substep + 1 }
        : { step: step + 1, substep: 1 };
    });
  const back = () =>
    setPosition(({ step, substep }) => {
      if (step > total) return { step: total, substep: countOf(signup[total - 1]) };
      if (substep > 1) return { step, substep: substep - 1 };
      if (step === 1) return { step, substep };
      return { step: step - 1, substep: countOf(signup[step - 2]) };
    });
  return {
    ...position,
    next,
    back,
    goTo: (step: number, substep = 1) => setPosition({ step, substep }),
    atStart: position.step === 1 && position.substep === 1,
    atEnd: position.step > total,
  };
}

function LayoutDemo({
  variant,
  name,
}: {
  variant: Exclude<StepperVariant, "circles">;
  name: string;
}) {
  const flow = useSignup();
  const reduced = useReducedMotionConfig();
  // Marks the current step as having a problem, to show each layout's error look.
  const [error, setError] = useState(false);
  const errorId = `${variant}-error`;
  const current = signup[flow.step - 1];
  const label = current ? (current.substeps?.[flow.substep - 1] ?? current.title) : "All done";

  const stepper = (orientation: "horizontal" | "vertical") => (
    <Stepper
      variant={variant}
      orientation={orientation}
      value={flow.step}
      substep={flow.substep}
      onValueChange={flow.goTo}
      aria-label={`Sign-up progress, ${name}, ${orientation}`}
    >
      {signup.map((step, index) => (
        <StepperItem
          key={step.title}
          title={step.title}
          substeps={step.substeps}
          error={error && index + 1 === flow.step}
        />
      ))}
    </Stepper>
  );

  return (
    <div className="grid w-full gap-4">
      <div className="rounded-lg border bg-background p-4">{stepper("horizontal")}</div>
      <div className="grid gap-6 rounded-lg border bg-background p-4 sm:grid-cols-[15rem_minmax(0,1fr)]">
        {stepper("vertical")}
        <div className="flex min-h-48 flex-col gap-4 sm:border-l sm:pl-6">
          <div className="relative flex-1 overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={`${flow.step}-${flow.substep}`}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ type: "spring", stiffness: 380, damping: 34 }}
              >
                <p className="text-xs text-muted-foreground">
                  {current ? current.title : `${signup.length} of ${signup.length} complete`}
                </p>
                <p className="mt-1 font-medium">{label}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {flow.atEnd
                    ? "Every step is complete. Click any of them to go back."
                    : hints[label]}
                </p>
                {error && !flow.atEnd && (
                  <p className="mt-3 text-sm font-medium text-destructive">
                    Something on this page needs fixing before you go on.
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="flex items-center justify-between gap-2">
            <Button variant="outline" size="sm" disabled={flow.atStart} onClick={flow.back}>
              Back
            </Button>
            <label
              htmlFor={errorId}
              className="ml-auto flex cursor-pointer items-center gap-2 text-sm text-muted-foreground"
            >
              <Switch id={errorId} checked={error} onCheckedChange={setError} />
              Show an error
            </label>
            {flow.atEnd ? (
              <Button size="sm" variant="secondary" onClick={() => flow.goTo(1)}>
                Start over
              </Button>
            ) : (
              <Button size="sm" onClick={flow.next}>
                Next
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function WithError() {
  return (
    <Stepper value={3} className="w-full">
      <StepperItem title="Cart" />
      <StepperItem title="Shipping" error description="Postcode missing" />
      <StepperItem title="Payment" />
    </Stepper>
  );
}

export function StepperShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="A setup wizard"
        description="Continue fills the line to the next step and draws a check in the one you leave. Finished steps are buttons, so you can click back to them."
        className="block"
      >
        <Wizard />
      </Demo>
      <Demo
        title="Vertical, with content"
        description="Each step's content sits under its title. Good for longer forms and checklists."
        className="block"
      >
        <Vertical />
      </Demo>
      <Demo
        title="A step with an error"
        description="error marks a step that needs attention, such as a form page with a missing field."
        className="block"
      >
        <WithError />
      </Demo>
      <Demo
        title="Chapters"
        description={`variant="chapters" · A segment per sub-step. The current chapter widens to show its title; stacked, it opens to list its sub-steps. Click a finished segment or name to go back to it.`}
        className="block"
      >
        <LayoutDemo variant="chapters" name="Chapters" />
      </Demo>
      <Demo
        title="Sections"
        description={`variant="sections" · One bar per step that fills as its sub-steps pass. The quietest layout, for when the page itself does the talking. Each bar splits into a slice per sub-step you can click.`}
        className="block"
      >
        <LayoutDemo variant="sections" name="Sections" />
      </Demo>
      <Demo
        title="Momentum"
        description={`variant="momentum" · Checks behind, a pill for where you are, and dots ahead that shrink and fade with distance. The pill travels as you go.`}
        className="block"
      >
        <LayoutDemo variant="momentum" name="Momentum" />
      </Demo>
      <Demo
        title="Glide"
        description={`variant="glide" · Like momentum, with the current step's sub-steps as dots inside the pill; the current one stretches into a dash. Click an earlier dot to go back to it.`}
        className="block"
      >
        <LayoutDemo variant="glide" name="Glide" />
      </Demo>
      <Demo
        title="Metro line"
        description={`variant="metro" · One line for the whole flow: a stop per sub-step and a tick where each step begins. Stacked, every stop is named. Click a stop you've passed to go back.`}
        className="block"
      >
        <LayoutDemo variant="metro" name="Metro line" />
      </Demo>
    </div>
  );
}
