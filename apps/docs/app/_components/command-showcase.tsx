"use client";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@eira/ui/components/command";
import { Calculator, Calendar, CreditCard, Settings, Smile, User } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";
import { SiteSearch } from "~/app/_components/site-search";

function InlineDemo() {
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="grid w-full gap-3">
      <Command className="rounded-lg border shadow-xs">
        <CommandInput placeholder="Type a command or search…" />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
          <CommandGroup heading="Suggestions">
            <CommandItem onSelect={setLast}>
              <Calendar /> Calendar
            </CommandItem>
            <CommandItem onSelect={setLast} keywords={["emoji", "smiley"]}>
              <Smile /> Search emoji
            </CommandItem>
            <CommandItem onSelect={setLast} disabled>
              <Calculator /> Calculator
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Settings">
            <CommandItem onSelect={setLast} keywords={["account", "me"]}>
              <User /> Profile <CommandShortcut>⌘P</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={setLast} keywords={["payment", "invoice", "card"]}>
              <CreditCard /> Billing <CommandShortcut>⌘B</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={setLast} keywords={["preferences"]}>
              <Settings /> Settings <CommandShortcut>⌘,</CommandShortcut>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {last ? `Ran “${last}”` : "Try “invoice” or “emoji”."}
      </p>
    </div>
  );
}

export function CommandShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Inline"
        description="Type to filter by name or keywords. The list eases to its new height and the highlight slides to the first match; the arrow keys and Enter do the rest."
      >
        <InlineDemo />
      </Demo>
      <Demo
        title="Palette"
        description="CommandDialog puts it in a dialog. This is the search from the site header, which ⌘K or Ctrl K opens on any page. Pick a component to jump to it."
      >
        <SiteSearch shortcut={false} className="w-64" />
      </Demo>
    </div>
  );
}
