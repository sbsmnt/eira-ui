"use client";

import { Button } from "@eira/ui/components/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@eira/ui/components/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@eira/ui/components/select";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function RoleDemo() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Role</FieldLabel>
      <Select defaultValue="editor">
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="viewer" description="Can view and comment.">
            Viewer
          </SelectItem>
          <SelectItem value="editor" description="Can edit, but not share.">
            Editor
          </SelectItem>
          <SelectItem value="admin" description="Full access, including billing.">
            Admin
          </SelectItem>
          <SelectSeparator />
          <SelectItem value="owner" disabled description="There can only be one.">
            Owner
          </SelectItem>
        </SelectContent>
      </Select>
      <FieldDescription>What they can do in this workspace.</FieldDescription>
    </Field>
  );
}

function TimezoneDemo() {
  const [zone, setZone] = useState("");
  const [submitted, setSubmitted] = useState(false);
  return (
    <form
      noValidate
      className="grid w-full max-w-sm gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
      }}
    >
      <Field invalid={submitted && !zone} required>
        <FieldLabel>Time zone</FieldLabel>
        <Select value={zone} onValueChange={setZone}>
          <SelectTrigger>
            <SelectValue placeholder="Choose a time zone" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Europe</SelectLabel>
              <SelectItem value="lisbon">Lisbon (WET)</SelectItem>
              <SelectItem value="london">London (GMT)</SelectItem>
              <SelectItem value="berlin">Berlin (CET)</SelectItem>
              <SelectItem value="athens">Athens (EET)</SelectItem>
            </SelectGroup>
            <SelectGroup>
              <SelectLabel>Americas</SelectLabel>
              <SelectItem value="new-york">New York (ET)</SelectItem>
              <SelectItem value="chicago">Chicago (CT)</SelectItem>
              <SelectItem value="los-angeles">Los Angeles (PT)</SelectItem>
              <SelectItem value="sao-paulo">São Paulo (BRT)</SelectItem>
            </SelectGroup>
            <SelectGroup>
              <SelectLabel>Asia and Pacific</SelectLabel>
              <SelectItem value="tokyo">Tokyo (JST)</SelectItem>
              <SelectItem value="singapore">Singapore (SGT)</SelectItem>
              <SelectItem value="sydney">Sydney (AET)</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
        <FieldError>Choose a time zone for your reminders.</FieldError>
      </Field>
      <Button type="submit" className="w-fit">
        {submitted && zone ? "Saved" : "Save"}
      </Button>
    </form>
  );
}

export function SelectShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="With descriptions"
        description="The highlight slides to the option under the pointer or keyboard, and the check draws itself in. Type a letter to jump to an option."
      >
        <RoleDemo />
      </Demo>
      <Demo
        title="Groups and validation"
        description="Save without choosing: the trigger shakes and the error slides in. Long lists scroll, with arrows at the ends."
      >
        <TimezoneDemo />
      </Demo>
    </div>
  );
}
