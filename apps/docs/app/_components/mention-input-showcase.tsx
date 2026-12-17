"use client";

import { Button } from "@eira/ui/components/button";
import { Field, FieldDescription, FieldLabel } from "@eira/ui/components/field";
import { type Mention, MentionInput, type MentionItem } from "@eira/ui/components/mention-input";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const people: MentionItem[] = [
  { id: "ana", label: "Ana Silva", description: "Product design" },
  { id: "ben", label: "Ben Ito", description: "Frontend" },
  { id: "chloe", label: "Chloé Martin", description: "Research" },
  { id: "dev", label: "Dev Patel", description: "Backend" },
  { id: "eli", label: "Eli Novak", description: "Support" },
  { id: "fatima", label: "Fatima Khan", description: "Marketing" },
  { id: "gus", label: "Gus Moreno", description: "Data" },
];

const topics: MentionItem[] = [
  { id: "launch", label: "launch", description: "Release planning" },
  { id: "bug", label: "bug", description: "Something's broken" },
  { id: "design-review", label: "design-review", description: "Weekly critique" },
  { id: "idea", label: "idea", description: "Worth exploring" },
];

function Comment() {
  const [text, setText] = useState("Looks great, ");
  const [mentions, setMentions] = useState<Mention[]>([]);
  const notified = [
    ...new Map(
      mentions.filter((each) => each.trigger === "@").map((each) => [each.item.id, each.item]),
    ).values(),
  ];

  return (
    <form className="grid w-full max-w-lg gap-3" onSubmit={(event) => event.preventDefault()}>
      <Field>
        <FieldLabel>Comment</FieldLabel>
        <MentionInput
          value={text}
          sources={{ "@": people, "#": topics }}
          placeholder="Write a comment…"
          onValueChange={(next, found) => {
            setText(next);
            setMentions(found);
          }}
        />
        <FieldDescription>Type @ to mention someone, or # for a topic.</FieldDescription>
      </Field>
      <div className="flex min-h-8 items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {notified.length
            ? `Will notify ${notified.map((person) => person.label).join(", ")}`
            : "No one will be notified"}
        </p>
        <Button size="sm" type="submit" disabled={!text.trim()}>
          Comment
        </Button>
      </div>
    </form>
  );
}

export function MentionInputShowcase() {
  return (
    <div className="grid gap-6">
      <Demo
        title="A comment box"
        description="Suggestions open under the caret and filter as you type; the arrow keys pick, Enter or Tab inserts, Escape dismisses. Chosen mentions are tinted, and the form gets them back to notify people."
      >
        <Comment />
      </Demo>
    </div>
  );
}
