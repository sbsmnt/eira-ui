"use client";

import {
  type Address,
  AddressAutocomplete,
  type AddressSuggestion,
} from "@eira/ui/components/address-autocomplete";
import { Field, FieldDescription, FieldLabel } from "@eira/ui/components/field";
import { Input } from "@eira/ui/components/input";
import { useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

// Made-up addresses, standing in for an address service.
const streets = ["Maple Street", "Harbour Road", "Mill Lane", "Station Road", "Orchard Avenue"];
const towns = [
  { city: "Northfield", region: "Westshire", postalCode: "NF1 4AB" },
  { city: "Easton", region: "Lakeshire", postalCode: "EA3 9XY" },
  { city: "Southbrook", region: "Westshire", postalCode: "SB7 2CD" },
];
const book: AddressSuggestion[] = streets.flatMap((street, s) =>
  towns.flatMap((town, t) =>
    [4, 12, 27].map((number) => {
      const line1 = `${number + s + t} ${street}`;
      return {
        id: `${s}-${t}-${number}`,
        label: line1,
        description: `${town.city}, ${town.region}`,
        address: { line1, ...town, country: "GB" },
      };
    }),
  ),
);

/** Answers after a moment, as a real service would. Yours would call your own server here. */
async function searchAddresses(query: string) {
  await new Promise((done) => setTimeout(done, 450));
  const words = query.toLowerCase().split(/[\s,]+/);
  return book
    .filter(({ label, description }) =>
      words.every((word) => `${label} ${description}`.toLowerCase().includes(word)),
    )
    .slice(0, 6);
}

function Delivery() {
  const [address, setAddress] = useState<Address>({});
  const edit = (part: keyof Address) => ({
    value: address[part] ?? "",
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      setAddress({ ...address, [part]: event.target.value }),
  });
  return (
    <div className="grid w-full max-w-md grid-cols-2 gap-4">
      <Field className="col-span-2">
        <FieldLabel>Address</FieldLabel>
        <AddressAutocomplete
          search={searchAddresses}
          value={address.line1 ?? ""}
          onValueChange={(line1) => setAddress((current) => ({ ...current, line1 }))}
          onAddressSelect={setAddress}
          placeholder="Start typing a street"
          attribution="Made-up addresses for this demo"
        />
        <FieldDescription>Try “maple”, “station easton” or “12 mill”.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Town or city</FieldLabel>
        <Input {...edit("city")} />
      </Field>
      <Field>
        <FieldLabel>Postcode</FieldLabel>
        <Input {...edit("postalCode")} />
      </Field>
    </div>
  );
}

function Unreliable() {
  const tries = useRef(0);
  return (
    <Field className="w-full max-w-md">
      <FieldLabel>Office</FieldLabel>
      <AddressAutocomplete
        search={async (query) => {
          const found = await searchAddresses(query);
          tries.current++;
          // Every other search fails.
          if (tries.current % 2) throw new Error("The service is down");
          return found;
        }}
        placeholder="Type “harbour”"
      />
    </Field>
  );
}

export function AddressAutocompleteShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Filling in a form"
        description="Pick a suggestion and the other fields fill themselves in. What you've typed stands out in each one, and an address that isn't listed can be typed in full."
      >
        <Delivery />
      </Demo>
      <Demo
        title="When the service fails"
        description="The first search here fails on purpose. Try again with the link or the Enter key."
      >
        <Unreliable />
      </Demo>
    </div>
  );
}
