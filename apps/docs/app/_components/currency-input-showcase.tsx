"use client";

import { CurrencyInput } from "@eira/ui/components/currency-input";
import { Field, FieldDescription, FieldError, FieldLabel } from "@eira/ui/components/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@eira/ui/components/select";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const currencies = ["EUR", "USD", "GBP", "BRL", "JPY"];

function Budget() {
  const [currency, setCurrency] = useState("EUR");
  const [amount, setAmount] = useState<number | null>(12500);
  return (
    <div className="flex w-full max-w-sm items-start gap-2">
      <Field className="min-w-0 flex-1" invalid={amount !== null && amount > 1_000_000}>
        <FieldLabel>Budget</FieldLabel>
        <CurrencyInput currency={currency} value={amount} onValueChange={setAmount} />
        <FieldDescription>
          Value: <code>{amount ?? "none yet"}</code>
        </FieldDescription>
        <FieldError>Budgets over a million need approval first.</FieldError>
      </Field>
      <Field className="w-24">
        <FieldLabel>Currency</FieldLabel>
        <Select value={currency} onValueChange={setCurrency}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {currencies.map((code) => (
              <SelectItem key={code} value={code}>
                {code}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
}

const places = [
  { locale: "en-US", currency: "USD", label: "English, US dollars" },
  { locale: "de-DE", currency: "EUR", label: "German, euros" },
  { locale: "pt-BR", currency: "BRL", label: "Brazilian Portuguese, reais" },
  { locale: "en-IN", currency: "INR", label: "Indian English, rupees" },
];

function Places() {
  return (
    <div className="grid w-full max-w-xl gap-4 sm:grid-cols-2">
      {places.map(({ locale, currency, label }) => (
        <Field key={locale}>
          <FieldLabel>{label}</FieldLabel>
          <CurrencyInput locale={locale} currency={currency} defaultValue={1234567.5} />
        </Field>
      ))}
    </div>
  );
}

export function CurrencyInputShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="An amount and its currency"
        description="Thousands are grouped as you type, and the cursor stays where you put it. The symbol rolls over when the currency changes, and yen take no decimals."
      >
        <Budget />
      </Demo>
      <Demo
        title="Each language's way"
        description="The separators, grouping and the symbol's side all follow the locale. Type . or , for the decimal point in any of them."
      >
        <Places />
      </Demo>
      <Demo
        title="Below zero"
        description="Set allowNegative for refunds and adjustments. Otherwise the minus sign is ignored."
      >
        <Field className="w-full max-w-xs">
          <FieldLabel>Adjustment</FieldLabel>
          <CurrencyInput currency="GBP" locale="en-GB" allowNegative defaultValue={-45} />
        </Field>
      </Demo>
    </div>
  );
}
