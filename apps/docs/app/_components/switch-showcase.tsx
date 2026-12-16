"use client";

import { Field, FieldDescription, FieldLabel } from "@eira/ui/components/field";
import { Switch } from "@eira/ui/components/switch";
import { Demo } from "~/app/_components/demo";

const settings = [
  {
    id: "email",
    label: "Email digest",
    description: "A summary of activity every Monday.",
    on: true,
  },
  { id: "mentions", label: "Mentions", description: "When someone @mentions you.", on: true },
  { id: "marketing", label: "Product news", description: "New features and tips.", on: false },
];

export function SwitchShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Settings"
        description="The thumb springs across, and stretches while you hold it, towards where it's about to go."
        className="grid w-full max-w-md gap-0 divide-y"
      >
        {settings.map((setting) => (
          <Field
            key={setting.id}
            className="grid-cols-[1fr_auto] items-center gap-x-4 py-3 first:pt-0 last:pb-0"
          >
            <FieldLabel>{setting.label}</FieldLabel>
            <Switch defaultChecked={setting.on} className="row-span-2" />
            <FieldDescription>{setting.description}</FieldDescription>
          </Field>
        ))}
      </Demo>
      <Demo
        title="Sizes and states"
        description="Small and medium, on, off and disabled."
        className="grid gap-4"
      >
        <div className="flex items-center gap-4">
          <Switch size="sm" aria-label="Small, off" />
          <Switch size="sm" aria-label="Small, on" defaultChecked />
          <Switch size="sm" aria-label="Small, disabled" disabled />
        </div>
        <div className="flex items-center gap-4">
          <Switch aria-label="Medium, off" />
          <Switch aria-label="Medium, on" defaultChecked />
          <Switch aria-label="Medium, disabled and on" disabled defaultChecked />
        </div>
      </Demo>
    </div>
  );
}
