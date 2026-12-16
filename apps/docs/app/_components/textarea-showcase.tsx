"use client";

import { Button } from "@eira/ui/components/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@eira/ui/components/field";
import { Textarea } from "@eira/ui/components/textarea";
import { cn } from "@eira/ui/lib/utils";
import { ArrowUp } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const BIO_LIMIT = 160;

function ComposerDemo() {
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState<{ id: number; text: string }[]>([]);

  function send() {
    if (!message.trim()) return;
    setSent((current) => [...current, { id: Date.now(), text: message.trim() }].slice(-3));
    setMessage("");
  }

  return (
    <div className="grid w-full max-w-md gap-3">
      {sent.length > 0 && (
        <ul className="grid justify-items-end gap-1.5 text-sm">
          {sent.map(({ id, text }) => (
            <li
              key={id}
              className="max-w-[80%] rounded-lg bg-primary px-3 py-1.5 whitespace-pre-wrap text-primary-foreground"
            >
              {text}
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <Textarea
          aria-label="Message"
          autoResize
          rows={1}
          placeholder="Write a message…"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
          className="max-h-48 pr-12"
        />
        <Button
          size="icon"
          aria-label="Send"
          disabled={!message.trim()}
          onClick={send}
          className="absolute right-1.5 bottom-1.5 size-7"
        >
          <ArrowUp />
        </Button>
      </div>
    </div>
  );
}

function BioDemo() {
  const [bio, setBio] = useState("Designer and engineer. I build interfaces that move.");
  const over = bio.length > BIO_LIMIT;
  return (
    <Field invalid={over} className="w-full max-w-md">
      <FieldLabel>Bio</FieldLabel>
      <Textarea value={bio} onChange={(event) => setBio(event.target.value)} rows={3} />
      <div className="flex items-start justify-between gap-3">
        <FieldDescription>Shown on your public profile.</FieldDescription>
        <span
          aria-hidden="true"
          className={cn(
            "font-mono text-xs tabular-nums text-muted-foreground transition-colors",
            over && "font-medium text-destructive",
          )}
        >
          {bio.length}/{BIO_LIMIT}
        </span>
      </div>
      <FieldError>{`Keep it to ${BIO_LIMIT} characters: ${bio.length - BIO_LIMIT} over.`}</FieldError>
    </Field>
  );
}

export function TextareaShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Grows with the text"
        description="With autoResize it starts as one line and grows up to its max height, then scrolls. Shift+Enter adds a line; Enter sends, and it shrinks back."
      >
        <ComposerDemo />
      </Demo>
      <Demo
        title="In a Field"
        description="Type past 160 characters: it shakes once and the error slides in, linked to the textarea."
      >
        <BioDemo />
      </Demo>
    </div>
  );
}
