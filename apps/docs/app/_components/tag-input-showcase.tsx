"use client";

import { Field, FieldDescription, FieldError, FieldLabel } from "@eira/ui/components/field";
import { TagInput } from "@eira/ui/components/tag-input";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Recipients() {
  const [emails, setEmails] = useState(["alex@example.com"]);
  const [refused, setRefused] = useState("");
  return (
    <Field invalid={!!refused} className="w-full max-w-md">
      <FieldLabel>Invite people</FieldLabel>
      <TagInput
        value={emails}
        onValueChange={(next) => {
          setEmails(next);
          setRefused("");
        }}
        max={5}
        validate={(tag) => {
          const email = tag.toLowerCase();
          if (EMAIL.test(email)) return email;
          setRefused(`“${tag}” isn't an email address`);
          return false;
        }}
        placeholder="name@example.com"
      />
      <FieldDescription>Up to 5 people. Paste a list to add them all at once.</FieldDescription>
      <FieldError>{refused}</FieldError>
    </Field>
  );
}

export function TagInputShowcase() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Demo
        title="Topics"
        description="Type and press Enter or a comma. Backspace in the empty field highlights the last tag, a second press removes it. Adding a tag that's already there makes it shake."
      >
        <Field className="w-full max-w-md">
          <FieldLabel>Topics</FieldLabel>
          <TagInput
            name="topics"
            defaultValue={["design systems", "motion", "react"]}
            placeholder="Add a topic…"
          />
        </Field>
      </Demo>
      <Demo
        title="Recipients"
        description="validate tidies each tag and turns away ones that aren't emails; the field shakes and says why. It stops taking text at the limit."
      >
        <Recipients />
      </Demo>
    </div>
  );
}
