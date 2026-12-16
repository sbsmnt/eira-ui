"use client";

import { Button } from "@eira/ui/components/button";
import { Spinner } from "@eira/ui/components/spinner";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function SaveDemo() {
  const [saving, setSaving] = useState(false);
  return (
    <Button
      loading={saving}
      loadingLabel="Saving"
      onClick={() => {
        setSaving(true);
        setTimeout(() => setSaving(false), 1800);
      }}
    >
      Save changes
    </Button>
  );
}

export function SpinnerShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Ring and dots"
        description="The ring's arc breathes as it turns, and the dots bounce in turn. Both take the text colour, so they fit on any surface. With reduced motion, the ring slows down and the dots fade instead."
        className="gap-6"
      >
        <Spinner size="sm" />
        <Spinner />
        <Spinner size="lg" className="text-primary" />
        <Spinner variant="dots" size="sm" />
        <Spinner variant="dots" />
        <Spinner variant="dots" size="lg" className="text-primary" />
      </Demo>
      <Demo
        title="In context"
        description="Next to a status line, or inside a button: Button's loading prop keeps its width and ignores clicks while it spins."
        className="gap-6"
      >
        <SaveDemo />
        <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner size="sm" label="Syncing" /> Syncing 3 files…
        </span>
        <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-sm">
          <Spinner variant="dots" size="sm" label="Typing" /> Ana is typing
        </span>
      </Demo>
    </div>
  );
}
