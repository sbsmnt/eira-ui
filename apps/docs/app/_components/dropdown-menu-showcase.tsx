"use client";

import { Button } from "@eira/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@eira/ui/components/dropdown-menu";
import {
  ChevronDown,
  Copy,
  Link2,
  LogOut,
  Mail,
  MessageSquare,
  Pencil,
  Settings2,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function ActionsDemo() {
  const [last, setLast] = useState<string | null>(null);
  const item = (label: string) => ({ onSelect: () => setLast(label) });
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            Project <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56">
          <DropdownMenuLabel>Eira website</DropdownMenuLabel>
          <DropdownMenuGroup>
            <DropdownMenuItem {...item("Rename")}>
              <Pencil /> Rename <DropdownMenuShortcut>⌘R</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem {...item("Duplicate")}>
              <Copy /> Duplicate <DropdownMenuShortcut>⌘D</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <UserPlus /> Invite people
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem {...item("Invite by email")}>
                  <Mail /> Email
                </DropdownMenuItem>
                <DropdownMenuItem {...item("Invite by message")}>
                  <MessageSquare /> Message
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem {...item("Copy invite link")}>
                  <Link2 /> Copy invite link
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuItem disabled>
              <Settings2 /> Settings
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" {...item("Delete")}>
            <Trash2 /> Delete project
          </DropdownMenuItem>
          <DropdownMenuItem {...item("Log out")}>
            <LogOut /> Log out <DropdownMenuShortcut>⇧⌘Q</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {last ? `Chose “${last}”` : "Nothing chosen yet"}
      </p>
    </>
  );
}

function ViewDemo() {
  const [columns, setColumns] = useState({ status: true, owner: true, due: false });
  const labels = { status: "Status", owner: "Owner", due: "Due date" };
  const [density, setDensity] = useState("comfortable");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          <Settings2 /> View
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-52">
        <DropdownMenuLabel inset>Columns</DropdownMenuLabel>
        {(Object.keys(columns) as (keyof typeof columns)[]).map((key) => (
          <DropdownMenuCheckboxItem
            key={key}
            checked={columns[key]}
            onCheckedChange={(checked) => setColumns((current) => ({ ...current, [key]: checked }))}
            // Keep the menu open to tick several.
            onSelect={(event) => event.preventDefault()}
          >
            {labels[key]}
          </DropdownMenuCheckboxItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuLabel inset>Density</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={density} onValueChange={setDensity}>
          <DropdownMenuRadioItem value="compact">Compact</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="comfortable">Comfortable</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="spacious">Spacious</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DropdownMenuShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Actions"
        description="Springs open from the button, and the highlight slides between items as you point or use the arrow keys. Typeahead jumps to an item, and the right arrow opens a submenu."
      >
        <ActionsDemo />
      </Demo>
      <Demo
        title="Checkboxes and radios"
        description="Ticks draw themselves in and the radio dot pops. These checkbox items keep the menu open, so you can tick several in one go."
      >
        <ViewDemo />
      </Demo>
    </div>
  );
}
