"use client";

import { Field, FieldDescription, FieldLabel } from "@eira/ui/components/field";
import { MultiSelect, type MultiSelectOption } from "@eira/ui/components/multi-select";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const people: MultiSelectOption[] = [
  { value: "alex", label: "Alex Morgan", description: "Design" },
  { value: "blake", label: "Blake Costa", description: "Engineering" },
  { value: "casey", label: "Casey Dubois", description: "Engineering" },
  { value: "devon", label: "Devon Hale", description: "Support" },
  { value: "eden", label: "Eden Brooks", description: "Design" },
  { value: "frankie", label: "Frankie Garcia", description: "Finance" },
  { value: "harper", label: "Harper Abara", description: "People", disabled: true },
  { value: "jordan", label: "Jordan Eriksen", description: "Engineering" },
];

const regions: MultiSelectOption[] = [
  "Azores",
  "Madeira",
  "Lisbon",
  "Porto",
  "Algarve",
  "Alentejo",
  "Minho",
  "Beira",
].map((label) => ({ value: label.toLowerCase(), label }));

// 5,000 made-up product codes.
const products: MultiSelectOption[] = Array.from({ length: 5000 }, (_, i) => ({
  value: String(i + 1),
  label: `Product ${String(i + 1).padStart(4, "0")}`,
}));

function Reviewers() {
  const [reviewers, setReviewers] = useState(["alex", "casey"]);
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Reviewers</FieldLabel>
      <MultiSelect
        options={people}
        value={reviewers}
        onValueChange={setReviewers}
        placeholder="Add people…"
      />
      <FieldDescription>Search by name or team.</FieldDescription>
    </Field>
  );
}

export function MultiSelectShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Pick several"
        description="The list stays open while you choose, and each choice pops in as a chip. Backspace highlights the last chip, then removes it."
      >
        <Reviewers />
      </Demo>
      <Demo
        title="With a limit"
        description="Once three are chosen, the other options fade until you take one away."
      >
        <MultiSelect
          aria-label="Regions"
          options={regions}
          defaultValue={["azores"]}
          max={3}
          placeholder="Up to three regions"
          wrapperClassName="max-w-sm"
        />
      </Demo>
      <Demo
        title="Long selections and long lists"
        description="While the list is closed, choices past the second fold into a count. This one has 5,000 options, and only those in view are drawn."
      >
        <MultiSelect
          aria-label="Products"
          options={products}
          defaultValue={["12", "140", "2048", "3100", "4999"]}
          maxVisible={2}
          placeholder="Search products"
          wrapperClassName="max-w-sm"
        />
      </Demo>
    </div>
  );
}
