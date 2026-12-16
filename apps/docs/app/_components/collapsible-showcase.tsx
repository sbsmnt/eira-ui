"use client";

import { Button } from "@eira/ui/components/button";
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@eira/ui/components/collapsible";
import { Field, FieldLabel } from "@eira/ui/components/field";
import { Input } from "@eira/ui/components/input";
import { Switch } from "@eira/ui/components/switch";
import { GitBranch } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const branches = ["main", "feat/menus", "feat/navigation", "feat/dates", "fix/scroll-fades"];

function BranchesDemo() {
  const [open, setOpen] = useState(false);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="grid w-full max-w-sm gap-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">{branches.length} branches</p>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm">
            {open ? "Show less" : "Show all"} <CollapsibleChevron />
          </Button>
        </CollapsibleTrigger>
      </div>
      <BranchRow name={branches[0] ?? "main"} />
      <CollapsibleContent className="grid gap-2">
        {branches.slice(1).map((name) => (
          <BranchRow key={name} name={name} />
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}

function BranchRow({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-2 rounded-md border px-3 py-2 font-mono text-sm">
      <GitBranch className="size-4 text-muted-foreground" /> {name}
    </div>
  );
}

function AdvancedDemo() {
  return (
    <Collapsible className="w-full max-w-sm rounded-lg border">
      <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between rounded-lg px-4 py-3 text-sm font-medium outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring">
        Advanced settings <CollapsibleChevron className="text-muted-foreground" />
      </CollapsibleTrigger>
      <CollapsibleContent className="grid gap-4 border-t px-4 py-4">
        <Field>
          <FieldLabel>Cache size (MB)</FieldLabel>
          <Input type="number" defaultValue={256} />
        </Field>
        <Field className="grid-cols-[1fr_auto] items-center">
          <FieldLabel className="font-normal">Verbose logs</FieldLabel>
          <Switch size="sm" />
        </Field>
      </CollapsibleContent>
    </Collapsible>
  );
}

export function CollapsibleShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Show more"
        description="The rest of the list eases open to its natural height and folds shut again. The chevron turns with it."
      >
        <BranchesDemo />
      </Demo>
      <Demo
        title="Advanced settings"
        description="A section that keeps rarely used controls out of the way. Once closed, its fields are skipped by the keyboard and screen readers."
      >
        <AdvancedDemo />
      </Demo>
    </div>
  );
}
