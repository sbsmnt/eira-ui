"use client";

import { Button } from "@eira/ui/components/button";
import { Checkbox } from "@eira/ui/components/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@eira/ui/components/field";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const toppings = ["Basil", "Mozzarella", "Olives", "Chilli"];

function SelectAllDemo() {
  const [chosen, setChosen] = useState<string[]>(["Basil", "Mozzarella"]);
  const all = chosen.length === toppings.length;
  const some = chosen.length > 0 && !all;

  return (
    <fieldset className="grid gap-2.5">
      <legend className="sr-only">Toppings</legend>
      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
        <Checkbox
          checked={all ? true : some ? "indeterminate" : false}
          onCheckedChange={() => setChosen(all ? [] : toppings)}
        />
        All toppings
      </label>
      <div className="ml-2 grid gap-2.5 border-l pl-4.5">
        {toppings.map((topping) => (
          <label key={topping} className="flex cursor-pointer items-center gap-2.5 text-sm">
            <Checkbox
              checked={chosen.includes(topping)}
              onCheckedChange={(checked) =>
                setChosen((current) =>
                  checked === true
                    ? toppings.filter((t) => t === topping || current.includes(t))
                    : current.filter((t) => t !== topping),
                )
              }
            />
            {topping}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function TermsDemo() {
  const [accepted, setAccepted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        setDone(accepted);
      }}
    >
      <Field invalid={submitted && !accepted} required>
        <div className="flex items-center gap-2.5">
          <Checkbox
            checked={accepted}
            onCheckedChange={(checked) => {
              setAccepted(checked === true);
              setDone(false);
            }}
          />
          <FieldLabel className="cursor-pointer">I accept the terms</FieldLabel>
        </div>
        <FieldDescription className="pl-7">
          You can read them any time in Settings.
        </FieldDescription>
        <FieldError className="pl-7">Accept the terms to continue.</FieldError>
      </Field>
      <Button type="submit" className="w-fit">
        {done ? "Account created" : "Create account"}
      </Button>
    </form>
  );
}

export function CheckboxShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Select all"
        description="The tick draws itself in. The parent shows a dash when only some are chosen (indeterminate), and the box squashes slightly on press."
      >
        <SelectAllDemo />
      </Demo>
      <Demo
        title="Validation"
        description="Submit without ticking it: the box shakes and the error slides in, linked to the checkbox."
      >
        <TermsDemo />
      </Demo>
      <Demo title="States" description="Unchecked, checked, indeterminate and disabled.">
        <Checkbox aria-label="Unchecked" />
        <Checkbox aria-label="Checked" defaultChecked />
        <Checkbox aria-label="Indeterminate" checked="indeterminate" />
        <Checkbox aria-label="Disabled" disabled />
        <Checkbox aria-label="Disabled and checked" disabled defaultChecked />
      </Demo>
    </div>
  );
}
