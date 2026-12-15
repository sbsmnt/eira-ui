"use client";

import { Button } from "@eira/ui/components/button";
import { spring } from "@eira/ui/lib/motion";
import { cn } from "@eira/ui/lib/utils";
import { type TokenSet, toStyleVariables } from "@eira/ui/theme/generate";
import { Bell, Check, Mail, Sparkles, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useId, useState } from "react";
import { EasingCurve } from "./easing-curve";

type PreviewProps = {
  tokens: TokenSet;
  mode: "light" | "dark";
  reducedMotion: boolean;
};

/**
 * A sample UI rendered with a generated token set. Tokens are applied as CSS variables on
 * the container, so the preview is themed independently of the docs site around it.
 */
export function ThemePreview({ tokens, mode, reducedMotion }: PreviewProps) {
  const style = {
    ...toStyleVariables(tokens),
    colorScheme: mode,
  } as React.CSSProperties;

  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
      <div
        style={style}
        data-mode={mode}
        className={cn(
          "@container rounded-xl border bg-background p-5 text-foreground shadow-sm",
          mode === "dark" && "dark",
        )}
      >
        <div className="mb-4 flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {mode} mode
          </span>
        </div>
        <div className="grid gap-4 @2xl:grid-cols-2">
          <ButtonsPanel />
          <PricingCard />
          <FormPanel />
          <MotionPanel easing={tokens["ease-spring"] ?? ""} />
        </div>
      </div>
    </MotionConfig>
  );
}

function Panel({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-lg border bg-surface p-4 text-surface-foreground", className)}>
      <h3 className="mb-3 text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function ButtonsPanel() {
  const [saving, setSaving] = useState(false);
  return (
    <Panel title="Buttons">
      <div className="flex flex-wrap gap-2">
        <Button size="sm">Primary</Button>
        <Button size="sm" variant="secondary">
          Secondary
        </Button>
        <Button size="sm" variant="outline">
          Outline
        </Button>
        <Button size="sm" variant="ghost">
          Ghost
        </Button>
        <Button size="sm" variant="destructive">
          Delete
        </Button>
        <Button size="sm" variant="link">
          Link
        </Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          loading={saving}
          loadingLabel="Saving"
          onClick={() => {
            setSaving(true);
            setTimeout(() => setSaving(false), 1500);
          }}
        >
          <Sparkles /> Save draft
        </Button>
        <Button variant="outline" size="icon" aria-label="Notifications">
          <Bell />
        </Button>
      </div>
    </Panel>
  );
}

function PricingCard() {
  return (
    <Panel title="Card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-lg font-semibold">Pro</p>
          <p className="text-sm text-muted-foreground">For growing teams</p>
        </div>
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
          Popular
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight">
        €24<span className="text-sm font-normal text-muted-foreground"> / month</span>
      </p>
      <ul className="mt-3 grid gap-1.5 text-sm">
        {["Unlimited projects", "Priority support", "Custom domains"].map((feature) => (
          <li key={feature} className="flex items-center gap-2">
            <Check className="size-4 text-primary" aria-hidden /> {feature}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex gap-2">
        <Button className="flex-1">Upgrade</Button>
        <Button variant="ghost">Compare</Button>
      </div>
    </Panel>
  );
}

function FormPanel() {
  const emailId = useId();
  const planId = useId();
  const termsId = useId();
  const [email, setEmail] = useState("hello@eira");
  const invalid = email.length > 0 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);

  const field = cn(
    "h-9 w-full rounded-md border border-input bg-background px-3 text-sm",
    "transition-[border-color,box-shadow] duration-(--duration-fast)",
    "focus-visible:border-ring focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25",
  );

  return (
    <Panel title="Form">
      <div className="grid gap-3">
        <div className="grid gap-1.5">
          <label htmlFor={emailId} className="text-sm font-medium">
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <input
              id={emailId}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={invalid}
              className={cn(
                field,
                "pl-9 aria-invalid:border-destructive aria-invalid:ring-destructive/20",
              )}
            />
          </div>
          <p className={cn("text-xs", invalid ? "text-destructive" : "text-muted-foreground")}>
            {invalid ? "Enter a valid email address." : "We'll never share it."}
          </p>
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={planId} className="text-sm font-medium">
            Plan
          </label>
          <select id={planId} className={cn(field, "accent-primary")} defaultValue="pro">
            <option value="starter">Starter</option>
            <option value="pro">Pro</option>
            <option value="team">Team</option>
          </select>
        </div>
        <label htmlFor={termsId} className="flex items-center gap-2 text-sm">
          <input id={termsId} type="checkbox" defaultChecked className="size-4 accent-primary" />I
          agree to the terms
        </label>
      </div>
      <p className="mt-3 text-xs text-muted-foreground italic">
        Native inputs styled with Eira tokens; Input, Select and Checkbox components are next.
      </p>
    </Panel>
  );
}

function MotionPanel({ easing }: { easing: string }) {
  const [on, setOn] = useState(true);
  const [toast, setToast] = useState(false);

  return (
    <Panel title="Motion">
      <div className="flex items-start justify-between gap-4">
        <div className="grid gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label="Example toggle"
            onClick={() => setOn(!on)}
            className="relative h-7 w-12 cursor-pointer rounded-full bg-input transition-colors duration-(--duration-base) aria-checked:bg-primary"
          >
            <span
              className={cn(
                "absolute top-1 left-1 size-5 rounded-full bg-background shadow transition-transform duration-(--duration-slow) ease-(--ease-spring)",
                on && "translate-x-5",
              )}
            />
          </button>
          <Button size="sm" variant="outline" onClick={() => setToast(true)}>
            <Bell /> Show toast
          </Button>
        </div>
        <EasingCurve easing={easing} label="--ease-spring" />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Toggles and presses use the CSS tokens. Toasts use Motion springs, which reduced motion
        turns into instant changes.
      </p>
      <div className="relative mt-3 h-14">
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={spring.smooth}
              onAnimationComplete={() => {
                setTimeout(() => setToast(false), 1800);
              }}
              className="absolute inset-x-0 flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2 text-sm shadow-lg"
            >
              <span className="flex items-center gap-2">
                <Check className="size-4 text-primary" aria-hidden /> Changes saved
              </span>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => setToast(false)}
                className="cursor-pointer rounded p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="size-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Panel>
  );
}
