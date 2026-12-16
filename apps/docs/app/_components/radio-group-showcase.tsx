"use client";

import { Button } from "@eira/ui/components/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@eira/ui/components/field";
import { RadioGroup, RadioGroupItem } from "@eira/ui/components/radio-group";
import { cn } from "@eira/ui/lib/utils";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const plans = [
  { id: "hobby", name: "Hobby", price: "Free", detail: "For side projects" },
  { id: "pro", name: "Pro", price: "€24/mo", detail: "For growing teams" },
  { id: "scale", name: "Scale", price: "€96/mo", detail: "For large organisations" },
];

function PlanDemo() {
  return (
    <Field className="w-full max-w-md">
      <FieldLabel>Plan</FieldLabel>
      <RadioGroup defaultValue="pro" className="gap-2">
        {plans.map((plan) => (
          <label
            key={plan.id}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-lg border bg-surface px-3.5 py-3",
              "transition-[border-color,background-color] duration-(--duration-fast) ease-(--ease-smooth) hover:bg-accent/50",
              "has-data-[state=checked]:border-primary has-data-[state=checked]:bg-accent",
            )}
          >
            <RadioGroupItem value={plan.id} />
            <span className="grid flex-1 gap-0.5">
              <span className="text-sm font-medium">{plan.name}</span>
              <span className="text-xs text-muted-foreground">{plan.detail}</span>
            </span>
            <span className="text-sm font-medium tabular-nums">{plan.price}</span>
          </label>
        ))}
      </RadioGroup>
      <FieldDescription>Change or cancel any time.</FieldDescription>
    </Field>
  );
}

function ShippingDemo() {
  const [method, setMethod] = useState("");
  const [submitted, setSubmitted] = useState(false);
  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
      }}
    >
      <Field invalid={submitted && !method} required>
        <FieldLabel>Delivery</FieldLabel>
        <RadioGroup value={method} onValueChange={setMethod}>
          {["Standard (3–5 days)", "Express (next day)", "Pick up in store"].map((option) => (
            <label key={option} className="flex cursor-pointer items-center gap-2.5 text-sm">
              <RadioGroupItem value={option} />
              {option}
            </label>
          ))}
        </RadioGroup>
        <FieldError>Choose how you'd like to receive it.</FieldError>
      </Field>
      <Button type="submit" className="w-fit">
        {submitted && method ? "Saved" : "Continue"}
      </Button>
    </form>
  );
}

export function RadioGroupShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="As cards"
        description="The dot springs in, and the whole card is clickable. Use the arrow keys to move between options."
      >
        <PlanDemo />
      </Demo>
      <Demo
        title="Validation"
        description="Continue without choosing: the group shakes and the error slides in. The FieldLabel names the group for screen readers."
      >
        <ShippingDemo />
      </Demo>
    </div>
  );
}
