"use client";

import { Button } from "@eira/ui/components/button";
import { Field, FieldDescription, FieldLabel } from "@eira/ui/components/field";
import {
  PasswordInput,
  type PasswordRule,
  PasswordStrength,
} from "@eira/ui/components/password-strength";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function SignUp() {
  const [password, setPassword] = useState("");
  return (
    <form className="grid w-full max-w-sm gap-4" onSubmit={(event) => event.preventDefault()}>
      <Field>
        <FieldLabel>New password</FieldLabel>
        <PasswordInput
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-describedby="signup-strength"
        />
        <PasswordStrength id="signup-strength" value={password} />
      </Field>
      <Button type="submit" className="justify-self-start">
        Create account
      </Button>
    </form>
  );
}

const pinRules: PasswordRule[] = [
  { label: "6 digits", test: (value) => /^\d{6}$/.test(value) },
  { label: "Not all the same digit", test: (value) => !/^(\d)\1*$/.test(value) },
  { label: "Not a run like 123456", test: (value) => !"01234567890 98765432109".includes(value) },
];

function Pin() {
  const [pin, setPin] = useState("");
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Card PIN</FieldLabel>
      <PasswordInput
        inputMode="numeric"
        maxLength={6}
        autoComplete="off"
        value={pin}
        onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
      />
      <PasswordStrength value={pin} rules={pinRules} />
    </Field>
  );
}

function MeterOnly() {
  const [password, setPassword] = useState("");
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Wi-Fi password</FieldLabel>
      <PasswordInput value={password} onChange={(event) => setPassword(event.target.value)} />
      <PasswordStrength value={password} hideRules />
      <FieldDescription>Shared with guests, so make it long.</FieldDescription>
    </Field>
  );
}

export function PasswordStrengthShowcase() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Demo
        wide
        title="Sign up"
        description="The bars fill and change colour as more rules pass, and each rule ticks itself off. The eye button shows what you've typed. Try “Sunny-days-42”."
      >
        <SignUp />
      </Demo>
      <Demo
        title="Your own rules"
        description="rules takes a label and a test for each. The strength is the share that pass."
      >
        <Pin />
      </Demo>
      <Demo
        title="Meter only"
        description="hideRules leaves just the bars and the strength's name."
      >
        <MeterOnly />
      </Demo>
    </div>
  );
}
