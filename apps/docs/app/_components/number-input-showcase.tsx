"use client";

import { Field, FieldDescription, FieldLabel } from "@eira/ui/components/field";
import { NumberInput } from "@eira/ui/components/number-input";
import { spring } from "@eira/ui/lib/motion";
import { motion } from "motion/react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const euros = { style: "currency", currency: "EUR" } as const;
const degrees = { style: "unit", unit: "degree", unitDisplay: "narrow" } as const;

function CartDemo() {
  const [quantity, setQuantity] = useState<number | null>(2);
  const [price, setPrice] = useState<number | null>(24);
  const total = (quantity ?? 0) * (price ?? 0);
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel>Seats</FieldLabel>
          <NumberInput value={quantity} onValueChange={setQuantity} min={1} max={50} />
        </Field>
        <Field>
          <FieldLabel>Price per seat</FieldLabel>
          <NumberInput
            value={price}
            onValueChange={setPrice}
            min={0}
            step={0.5}
            locale="en-IE"
            formatOptions={euros}
          />
        </Field>
      </div>
      <p className="flex items-baseline justify-between border-t pt-3 text-sm">
        <span className="text-muted-foreground">Monthly total</span>
        <span className="font-semibold tabular-nums">
          {new Intl.NumberFormat("en-IE", euros).format(total)}
        </span>
      </p>
    </div>
  );
}

function RotationDemo() {
  const [angle, setAngle] = useState<number | null>(15);
  return (
    <div className="flex w-full max-w-sm items-center gap-5">
      <Field className="flex-1">
        <FieldLabel>Rotation</FieldLabel>
        <NumberInput
          value={angle}
          onValueChange={setAngle}
          min={-180}
          max={180}
          formatOptions={degrees}
          scrub
        />
        <FieldDescription>Drag the ↔ handle. Hold Shift for steps of 10.</FieldDescription>
      </Field>
      <div className="grid size-20 shrink-0 place-items-center rounded-lg border bg-muted">
        <motion.div
          animate={{ rotate: angle ?? 0 }}
          transition={spring.snappy}
          className="size-9 rounded-md bg-primary shadow-sm"
        />
      </div>
    </div>
  );
}

export function NumberInputShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Steppers and formatting"
        description="Hold − or + to keep stepping. The number nudges in the direction it moved and bumps when it hits a limit. Prices show as currency, then switch to plain digits while you type."
      >
        <CartDemo />
      </Demo>
      <Demo
        title="Drag to scrub"
        description="With scrub, a handle changes the value as you drag sideways, as in design tools. Arrow keys, Page Up/Down, Home and End work too."
      >
        <RotationDemo />
      </Demo>
    </div>
  );
}
