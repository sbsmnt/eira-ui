"use client";

import { InlineEdit } from "@eira/ui/components/inline-edit";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function Project() {
  const [name, setName] = useState("Northwind redesign");
  const [summary, setSummary] = useState(
    "A fresh look for the storefront, with faster checkout and clearer prices.",
  );
  return (
    <div className="grid w-full max-w-md gap-2">
      <InlineEdit
        label="Project name"
        value={name}
        onValueChange={setName}
        validate={(value) => (value ? undefined : "A project needs a name.")}
        className="text-2xl font-semibold tracking-tight"
      />
      <InlineEdit
        label="Summary"
        multiline
        value={summary}
        onValueChange={setSummary}
        placeholder="Add a summary"
        className="text-sm text-muted-foreground"
      />
    </div>
  );
}

const taken = ["admin", "support", "help"];

function Username() {
  const [username, setUsername] = useState("sam.lee");
  return (
    <div className="grid w-full max-w-xs gap-1">
      <span className="text-xs font-medium text-muted-foreground">Username</span>
      <InlineEdit
        label="Username"
        value={username}
        className="text-sm"
        validate={(value) =>
          /^[a-z0-9._]{3,}$/.test(value)
            ? undefined
            : "3 or more lowercase letters, numbers, dots or underscores."
        }
        onValueChange={(value) =>
          // A pretend server check that takes a moment.
          new Promise<void>((resolve, reject) =>
            setTimeout(() => {
              if (taken.includes(value)) reject(new Error(`“${value}” is taken.`));
              else {
                setUsername(value);
                resolve();
              }
            }, 900),
          )
        }
      />
    </div>
  );
}

export function InlineEditShowcase() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Demo
        title="Rename in place"
        description="Click the name or the summary. The field keeps their font and grows as you type. Enter saves (Cmd+Enter for the summary), Escape cancels, clicking away saves."
      >
        <Project />
      </Demo>
      <Demo
        title="Saving to a server"
        description="onValueChange can return a promise: the field waits, and keeps an error open if it fails. Try “admin”."
      >
        <Username />
      </Demo>
    </div>
  );
}
