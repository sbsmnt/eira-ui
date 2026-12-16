"use client";

import { Field, FieldDescription, FieldError, FieldLabel } from "@eira/ui/components/field";
import { OTPInput } from "@eira/ui/components/otp-input";
import { Spinner } from "@eira/ui/components/spinner";
import { CircleCheck } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function VerifyDemo() {
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "checking" | "wrong" | "right">("idle");

  return (
    <Field invalid={state === "wrong"} className="max-w-sm">
      <FieldLabel>Verification code</FieldLabel>
      <div className="flex items-center gap-3">
        <OTPInput
          groups={[3, 3]}
          value={code}
          // Read-only while checking keeps focus in the boxes, ready to fix a wrong code.
          readOnly={state === "checking"}
          disabled={state === "right"}
          onValueChange={(next) => {
            setCode(next);
            if (state === "wrong") setState("idle");
          }}
          onComplete={(full) => {
            setState("checking");
            setTimeout(() => setState(full === "246810" ? "right" : "wrong"), 900);
          }}
        />
        {state === "checking" && <Spinner size="sm" label="Checking the code" />}
        {state === "right" && (
          <CircleCheck className="size-5 text-emerald-500" aria-label="Verified" />
        )}
      </div>
      <FieldDescription>
        {state === "right" ? (
          <button
            type="button"
            className="cursor-pointer underline underline-offset-4"
            onClick={() => {
              setCode("");
              setState("idle");
            }}
          >
            Start again
          </button>
        ) : (
          <>Type or paste the code we sent. Try 246810.</>
        )}
      </FieldDescription>
      <FieldError>That code isn't right. Check the message and try again.</FieldError>
    </Field>
  );
}

export function OTPInputShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Verify"
        description="Each digit pops into its box and the ring slides on to the next one. Pasting a whole code works, even with a dash in it. A wrong code shakes the boxes."
      >
        <VerifyDemo />
      </Demo>
      <Demo
        title="PIN and letters"
        description="mask hides the characters, like a PIN. pattern takes letters and digits for codes such as gift cards, and the boxes come in three sizes."
        className="grid gap-5"
      >
        <Field>
          <FieldLabel>PIN</FieldLabel>
          <OTPInput length={4} mask size="lg" />
        </Field>
        <Field>
          <FieldLabel>Gift card</FieldLabel>
          <OTPInput length={8} groups={[4, 4]} pattern="alphanumeric" size="sm" />
        </Field>
      </Demo>
    </div>
  );
}
