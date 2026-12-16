"use client";

import { Checkbox } from "@eira/ui/components/checkbox";
import { Label } from "@eira/ui/components/label";
import { RadioGroup, RadioGroupItem } from "@eira/ui/components/radio-group";
import { Switch } from "@eira/ui/components/switch";
import { Demo } from "~/app/_components/demo";

export function LabelShowcase() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Demo
        title="Beside a control"
        description="Clicking the text toggles the control. A required marker is shown but not read out, since the control says it's required."
        className="grid gap-4"
      >
        <div className="flex items-center gap-2">
          <Checkbox id="label-terms" className="peer" required />
          <Label htmlFor="label-terms" required>
            Accept the terms
          </Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="label-digest" defaultChecked className="peer" />
          <Label htmlFor="label-digest">Weekly digest</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="label-beta" className="peer" disabled />
          <Label htmlFor="label-beta">Beta features (not available on this plan)</Label>
        </div>
      </Demo>
      <Demo
        title="In a radio group"
        description="Each option gets its own label; a disabled option's label fades with it."
        className="grid gap-3"
      >
        <RadioGroup defaultValue="email" aria-label="Contact by" className="grid gap-3">
          {[
            ["email", "Email"],
            ["sms", "Text message"],
            ["post", "Post", true],
          ].map(([value, text, disabled]) => (
            <div key={value as string} className="flex items-center gap-2">
              <RadioGroupItem
                id={`label-${value}`}
                value={value as string}
                disabled={!!disabled}
                className="peer"
              />
              <Label htmlFor={`label-${value}`}>{text}</Label>
            </div>
          ))}
        </RadioGroup>
      </Demo>
    </div>
  );
}
