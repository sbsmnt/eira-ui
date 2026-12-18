"use client";

import { Combobox, type ComboboxOption } from "@eira/ui/components/combobox";
import { Field, FieldDescription, FieldLabel } from "@eira/ui/components/field";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const cities: ComboboxOption[] = [
  { value: "lisbon", label: "Lisbon", description: "Portugal" },
  { value: "porto", label: "Porto", description: "Portugal" },
  { value: "madrid", label: "Madrid", description: "Spain" },
  { value: "barcelona", label: "Barcelona", description: "Spain" },
  { value: "paris", label: "Paris", description: "France" },
  { value: "berlin", label: "Berlin", description: "Germany" },
  { value: "zurich", label: "Zürich", description: "Switzerland" },
  { value: "malmo", label: "Malmö", description: "Sweden" },
  { value: "krakow", label: "Kraków", description: "Poland" },
  { value: "reykjavik", label: "Reykjavík", description: "Iceland" },
  { value: "istanbul", label: "İstanbul", description: "Türkiye", disabled: true },
];

const languages: ComboboxOption[] = [
  "TypeScript",
  "JavaScript",
  "Python",
  "Rust",
  "Go",
  "Swift",
  "Kotlin",
  "Elixir",
].map((name) => ({ value: name.toLowerCase(), label: name }));

// 12,000 made-up parts, to show that a long list stays quick.
const materials = ["Steel", "Brass", "Oak", "Nylon", "Copper", "Ceramic"];
const shapes = ["bolt", "washer", "bracket", "hinge", "spacer", "bearing", "clip", "sleeve"];
const parts: ComboboxOption[] = Array.from({ length: 12_000 }, (_, i) => ({
  value: `part-${i + 1}`,
  label: `${materials[i % materials.length]} ${shapes[Math.floor(i / 6) % shapes.length]} ${i + 1}`,
}));

function CityDemo() {
  const [city, setCity] = useState<string | null>("lisbon");
  const chosen = cities.find((option) => option.value === city);
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Office</FieldLabel>
      <Combobox
        options={cities}
        value={city}
        onValueChange={setCity}
        placeholder="Search cities or countries"
        emptyText="No office there yet."
      />
      <FieldDescription>
        {chosen ? `${chosen.label}, ${chosen.description}.` : "No office chosen."} Try “zur” or
        “spain”.
      </FieldDescription>
    </Field>
  );
}

export function ComboboxShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Search as you type"
        description="Matches labels and descriptions, ignoring case and accents. Arrow keys move the sliding highlight, Enter picks, Escape puts back the last choice."
      >
        <CityDemo />
      </Demo>
      <Demo
        title="Thousands of options"
        description="12,000 parts to pick from. Past a hundred matches, only the options in view are drawn, so it opens and searches as quickly as a short list. Press End to jump to the last one."
      >
        <Combobox
          aria-label="Part"
          options={parts}
          placeholder="Search 12,000 parts"
          wrapperClassName="max-w-sm"
        />
      </Demo>
      <Demo
        title="Sizes"
        description="Matches Input and Select, so they line up in a form."
        className="grid w-full max-w-sm gap-3"
      >
        <Combobox
          size="sm"
          aria-label="Small language picker"
          options={languages}
          placeholder="Small"
        />
        <Combobox aria-label="Medium language picker" options={languages} placeholder="Medium" />
        <Combobox
          size="lg"
          aria-label="Large language picker"
          options={languages}
          placeholder="Large"
        />
      </Demo>
    </div>
  );
}
