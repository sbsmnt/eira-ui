"use client";

import { Button } from "@eira/ui/components/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@eira/ui/components/command";
import { Kbd } from "@eira/ui/components/kbd";
import {
  Calculator,
  Calendar,
  CreditCard,
  FilePlus,
  Moon,
  Search,
  Settings,
  Smile,
  User,
  UserPlus,
} from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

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

function PaletteDemo() {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  const run = (name: string) => {
    setLast(name);
    setOpen(false);
  };
  return (
    <div className="grid w-full max-w-xs gap-3">
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="justify-between font-normal text-muted-foreground"
      >
        <span className="flex items-center gap-2">
          <Search /> Search commands…
        </span>
        <Kbd>⌘J</Kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen} shortcut="j">
        <CommandInput placeholder="What do you need?" />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
          <CommandGroup heading="Create">
            <CommandItem onSelect={run} keywords={["document", "page"]}>
              <FilePlus /> New file <CommandShortcut>⌘N</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={run} keywords={["team", "member"]}>
              <UserPlus /> Invite people
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Preferences">
            <CommandItem onSelect={run} keywords={["theme", "night"]}>
              <Moon /> Toggle dark mode
            </CommandItem>
            <CommandItem onSelect={run} keywords={["preferences"]}>
              <Settings /> Settings <CommandShortcut>⌘,</CommandShortcut>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {last ? `Ran “${last}”` : "Click it, or press ⌘J or Ctrl J."}
      </p>
    </div>
  );
}

export function CommandShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Inline"
        description="Type to filter by name or keywords. The list eases to its new height and the highlight slides to the first match; the arrow keys and Enter do the rest."
      >
        <InlineDemo />
      </Demo>
      <Demo
        title="Palette"
        description="CommandDialog puts it in a dialog, opened by a button or a shortcut: here ⌘J or Ctrl J. The search in the site header is built the same way."
      >
        <PaletteDemo />
      </Demo>
    </div>
  );
}
