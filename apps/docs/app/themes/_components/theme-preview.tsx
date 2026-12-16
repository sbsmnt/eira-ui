"use client";

import { Badge } from "@eira/ui/components/badge";
import { Button } from "@eira/ui/components/button";
import { Checkbox } from "@eira/ui/components/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@eira/ui/components/field";
import { Input } from "@eira/ui/components/input";
import { Label } from "@eira/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@eira/ui/components/select";
import { Switch } from "@eira/ui/components/switch";
import { spring } from "@eira/ui/lib/motion";
import { cn } from "@eira/ui/lib/utils";
import { type TokenSet, toStyleVariables } from "@eira/ui/theme/generate";
import { Bell, Check, Mail, Sparkles, X } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { createContext, useContext, useId, useState } from "react";
import { EasingCurve } from "./easing-curve";

/** The preview's root element, so popups can open inside it and keep its colours. */
const PreviewRoot = createContext<HTMLElement | null>(null);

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
  const [root, setRoot] = useState<HTMLDivElement | null>(null);

  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
      <div
        ref={setRoot}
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
        <PreviewRoot.Provider value={root}>
          <div className="grid gap-4 @2xl:grid-cols-2">
            <ButtonsPanel />
            <PricingCard />
            <FormPanel />
            <MotionPanel easing={tokens["ease-spring"] ?? ""} />
          </div>
        </PreviewRoot.Provider>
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
        <Badge variant="soft">Popular</Badge>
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
  const termsId = useId();
  const root = useContext(PreviewRoot);
  const [email, setEmail] = useState("hello@eira");
  const invalid = email.length > 0 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);

  return (
    <Panel title="Form">
      <div className="grid gap-3">
        <Field invalid={invalid}>
          <FieldLabel>Email</FieldLabel>
          <Input
            size="sm"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            startIcon={<Mail />}
          />
          <FieldDescription>We'll never share it.</FieldDescription>
          <FieldError>Enter a valid email address.</FieldError>
        </Field>
        <Field>
          <FieldLabel>Plan</FieldLabel>
          <Select defaultValue="pro">
            <SelectTrigger size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent container={root}>
              <SelectItem value="starter">Starter</SelectItem>
              <SelectItem value="pro">Pro</SelectItem>
              <SelectItem value="team">Team</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <div className="flex items-center gap-2">
          <Checkbox id={termsId} defaultChecked className="peer" />
          <Label htmlFor={termsId} className="font-normal">
            I agree to the terms
          </Label>
        </div>
      </div>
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
          <Switch checked={on} onCheckedChange={setOn} aria-label="Example toggle" />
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
