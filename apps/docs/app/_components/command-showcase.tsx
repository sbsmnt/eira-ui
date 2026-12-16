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
import { Kbd, KbdGroup } from "@eira/ui/components/kbd";
import {
  Calculator,
  Calendar,
  CreditCard,
  FileText,
  Palette,
  Search,
  Settings,
  Shapes,
  Smile,
  User,
} from "lucide-react";
import { useRouter } from "next/navigation";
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

const sections = [
  ["button", "Button"],
  ["button-group", "Button group"],
  ["input", "Input & Field"],
  ["input-group", "Input group"],
  ["label", "Label"],
  ["tag-input", "Tag input"],
  ["file-upload", "File upload"],
  ["select", "Select"],
  ["otp-input", "OTP input"],
  ["combobox", "Combobox"],
  ["date-picker", "Date picker"],
  ["calendar", "Calendar"],
  ["checkbox", "Checkbox"],
  ["switch", "Switch"],
  ["toggle", "Toggle"],
  ["slider", "Slider"],
  ["form", "Form"],
  ["popover", "Popover"],
  ["tooltip", "Tooltip"],
  ["hover-card", "Hover card"],
  ["dropdown-menu", "Dropdown menu"],
  ["context-menu", "Context menu"],
  ["menubar", "Menubar"],
  ["dialog", "Dialog"],
  ["alert-dialog", "Alert dialog"],
  ["drawer", "Drawer"],
  ["sheet", "Sheet"],
  ["toast", "Toast"],
  ["alert", "Alert"],
  ["card", "Card"],
  ["empty", "Empty"],
  ["badge", "Badge"],
  ["kbd", "Kbd"],
  ["separator", "Separator"],
  ["aspect-ratio", "Aspect ratio"],
  ["avatar", "Avatar"],
  ["spinner", "Spinner"],
  ["progress", "Progress"],
  ["tabs", "Tabs"],
  ["navigation-menu", "Navigation menu"],
  ["breadcrumb", "Breadcrumb"],
  ["pagination", "Pagination"],
  ["accordion", "Accordion"],
  ["collapsible", "Collapsible"],
  ["item", "Item"],
  ["table", "Table"],
  ["scroll-area", "Scroll area"],
  ["resizable", "Resizable"],
  ["carousel", "Carousel"],
  ["sidebar", "Sidebar"],
] as const;

function PaletteDemo() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const run = (action: () => void) => {
    setOpen(false);
    action();
  };
  const jump = (id: string) =>
    run(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      history.replaceState(null, "", `#${id}`);
    });

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)} className="w-64 justify-between">
        <span className="flex items-center gap-2 text-muted-foreground">
          <Search /> Search the docs…
        </span>
        <KbdGroup>
          <Kbd listen>⌘</Kbd>
          <Kbd listen>K</Kbd>
        </KbdGroup>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen} shortcut="k">
        <CommandInput placeholder="Search components and pages…" />
        <CommandList>
          <CommandEmpty>Nothing found.</CommandEmpty>
          <CommandGroup heading="Pages">
            <CommandItem
              keywords={["colours", "colors", "brand", "presets"]}
              onSelect={() => run(() => router.push("/themes"))}
            >
              <Palette /> Theme playground
            </CommandItem>
            <CommandItem
              keywords={["lucide", "animated"]}
              onSelect={() => run(() => router.push("/icons"))}
            >
              <Shapes /> Animated icons
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Components">
            {sections.map(([id, label]) => (
              <CommandItem key={id} value={label} keywords={[id]} onSelect={() => jump(id)}>
                <FileText /> {label}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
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
        description="CommandDialog puts it in a dialog and opens it with ⌘K or Ctrl K, from anywhere on this page. Pick a component to jump to it."
      >
        <PaletteDemo />
      </Demo>
    </div>
  );
}
