"use client";

import { Button } from "@eira/ui/components/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@eira/ui/components/field";
import { isValidPhoneNumber, PhoneInput } from "@eira/ui/components/phone-input";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function MobileNumber() {
  const [phone, setPhone] = useState("");
  const [checked, setChecked] = useState(false);
  return (
    <form
      noValidate
      className="grid w-full max-w-sm gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setChecked(true);
      }}
    >
      <Field invalid={checked && !isValidPhoneNumber(phone)}>
        <FieldLabel>Mobile number</FieldLabel>
        <PhoneInput
          name="mobile"
          defaultCountry="PT"
          suggested={["PT", "ES", "GB", "US"]}
          value={phone}
          onValueChange={(value) => {
            setPhone(value);
            setChecked(false);
          }}
        />
        <FieldDescription>
          Value: <code>{phone || "none yet"}</code>
        </FieldDescription>
        <FieldError>That isn't a full number for this country.</FieldError>
      </Field>
      <Button type="submit" className="justify-self-start">
        {checked && isValidPhoneNumber(phone) ? "Looks right" : "Check number"}
      </Button>
    </form>
  );
}

export function PhoneInputShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="With any country"
        description="Pick a country by name, code or calling code, or paste a number that starts with + and it picks itself. The number is formatted the way that country writes it."
      >
        <MobileNumber />
      </Demo>
      <Demo
        title="A few countries"
        description="Limit the list to the places you serve, and name them in your own language."
      >
        <Field className="w-full max-w-sm">
          <FieldLabel>Telefone</FieldLabel>
          <PhoneInput
            countries={["PT", "ES", "FR", "DE", "BR"]}
            defaultCountry="PT"
            locale="pt"
            labels={{
              country: "País",
              search: "Procurar países…",
              empty: "Nenhum país encontrado.",
            }}
          />
        </Field>
      </Demo>
      <Demo
        title="Disabled"
        description="Joins a Field like the other inputs, so a disabled Field turns off the picker too."
      >
        <Field disabled className="w-full max-w-sm">
          <FieldLabel>Work phone</FieldLabel>
          <PhoneInput defaultValue="+12025550123" />
        </Field>
      </Demo>
    </div>
  );
}
