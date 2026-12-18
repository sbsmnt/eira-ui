"use client";

import { Field, FieldDescription, FieldError, FieldLabel } from "@eira/ui/components/field";
import { MaskedInput, masks } from "@eira/ui/components/masked-input";
import { CreditCard } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

/** Whether day, month and year make a real date. */
function isRealDate(value: string) {
  const [day, month, year] = [value.slice(0, 2), value.slice(2, 4), value.slice(4)].map(Number);
  const date = new Date(Date.UTC(year ?? 0, (month ?? 0) - 1, day));
  return date.getUTCDate() === day && date.getUTCMonth() + 1 === month;
}

function DateOfBirth() {
  const [date, setDate] = useState("");
  const [complete, setComplete] = useState(false);
  return (
    <Field className="w-full max-w-xs" invalid={complete && !isRealDate(date)}>
      <FieldLabel>Date of birth</FieldLabel>
      <MaskedInput
        mask={masks.date}
        guide="DD/MM/YYYY"
        value={date}
        onValueChange={(value, details) => {
          setDate(value);
          setComplete(details.complete);
        }}
      />
      <FieldDescription>Just type the digits, or paste a whole date.</FieldDescription>
      <FieldError>There's no such day. Check the day and month.</FieldError>
    </Field>
  );
}

function CardDetails() {
  return (
    <div className="grid w-full max-w-sm grid-cols-2 gap-4">
      <Field className="col-span-2">
        <FieldLabel>Card number</FieldLabel>
        <MaskedInput
          mask={masks.card}
          autoComplete="cc-number"
          placeholder="1234 5678 9012 3456"
          startIcon={<CreditCard />}
        />
        <FieldDescription>Start with 37 to see the groups change.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Expiry</FieldLabel>
        <MaskedInput mask={masks.expiry} guide="MM/YY" autoComplete="cc-exp" />
      </Field>
      <Field>
        <FieldLabel>Security code</FieldLabel>
        <MaskedInput mask="9999" placeholder="123" autoComplete="cc-csc" />
      </Field>
    </div>
  );
}

function BookingCode() {
  const [code, setCode] = useState("");
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Booking reference</FieldLabel>
      <MaskedInput
        mask="aaa-9999-**"
        guide="ABC-1234-X9"
        uppercase
        value={code}
        onValueChange={setCode}
        className="font-mono"
      />
      <FieldDescription>
        Value: <code>{code || "none yet"}</code>
      </FieldDescription>
    </Field>
  );
}

export function MaskedInputShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="A date"
        description="The slashes put themselves in, and what's left to type shows faintly. Backspace runs straight through them."
      >
        <DateOfBirth />
      </Demo>
      <Demo
        title="Card details"
        description="A mask can depend on what's been typed, so American Express numbers get their own groups."
      >
        <CardDetails />
      </Demo>
      <Demo
        title="Letters and digits"
        description="Use a for a letter, 9 for a digit and * for either. Letters turn into capitals, and the value leaves the punctuation out."
      >
        <BookingCode />
      </Demo>
    </div>
  );
}
