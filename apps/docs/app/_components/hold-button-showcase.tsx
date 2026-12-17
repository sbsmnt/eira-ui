"use client";

import { HoldButton } from "@eira/ui/components/hold-button";
import { Power, Trash2 } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function DeleteProject() {
  const [deleted, setDeleted] = useState(0);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <HoldButton
          variant="destructive"
          onComplete={() => setDeleted((count) => count + 1)}
          doneLabel="Deleted"
        >
          <Trash2 aria-hidden="true" />
          Hold to delete
        </HoldButton>
        <HoldButton
          variant="outline"
          onComplete={() => {}}
          holdDuration={2500}
          doneLabel="Signed out"
        >
          <Power aria-hidden="true" />
          Sign out everywhere
        </HoldButton>
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {deleted
          ? `Deleted ${deleted} time${deleted === 1 ? "" : "s"}. It resets on its own.`
          : "Let go early and nothing happens."}
      </p>
    </div>
  );
}

export function HoldButtonShowcase() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Demo
        title="Hold to confirm"
        description="A fill sweeps across while you hold, by pointer or with Space or Enter. Let go early and it drains away; a quick click nudges the button as a hint. The second one needs 2.5 seconds."
      >
        <DeleteProject />
      </Demo>
      <Demo
        title="Variants and sizes"
        description="It takes Button's variants and sizes. The fill is a tint of the text colour, so it suits each."
      >
        <HoldButton size="sm" variant="secondary" onComplete={() => {}}>
          Archive
        </HoldButton>
        <HoldButton onComplete={() => {}} doneLabel="Published">
          Publish
        </HoldButton>
        <HoldButton size="lg" variant="outline" onComplete={() => {}} doneLabel="Reset">
          Reset all
        </HoldButton>
      </Demo>
    </div>
  );
}
