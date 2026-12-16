"use client";

import { Toggle, ToggleGroup, ToggleGroupItem } from "@eira/ui/components/toggle";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Kanban,
  LayoutGrid,
  List,
  Star,
  Strikethrough,
  Underline,
} from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function ToggleDemo() {
  const [starred, setStarred] = useState(false);
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-1">
        <Toggle aria-label="Bold" defaultPressed>
          <Bold />
        </Toggle>
        <Toggle aria-label="Italic">
          <Italic />
        </Toggle>
        <Toggle aria-label="Underline">
          <Underline />
        </Toggle>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Toggle variant="outline" pressed={starred} onPressedChange={setStarred}>
          <Star className={starred ? "fill-current text-amber-500" : undefined} />
          {starred ? "Starred" : "Star"}
        </Toggle>
        <Toggle variant="outline" size="sm" aria-label="Strikethrough">
          <Strikethrough />
        </Toggle>
        <Toggle variant="outline" size="lg" aria-label="Bold (large)">
          <Bold />
        </Toggle>
      </div>
    </div>
  );
}

function GroupsDemo() {
  const [view, setView] = useState("grid");
  return (
    <div className="grid gap-5">
      <ToggleGroup type="single" defaultValue="left" aria-label="Text alignment">
        <ToggleGroupItem value="left" aria-label="Align left">
          <AlignLeft />
        </ToggleGroupItem>
        <ToggleGroupItem value="center" aria-label="Align centre">
          <AlignCenter />
        </ToggleGroupItem>
        <ToggleGroupItem value="right" aria-label="Align right">
          <AlignRight />
        </ToggleGroupItem>
        <ToggleGroupItem value="justify" aria-label="Justify">
          <AlignJustify />
        </ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup
        type="single"
        variant="outline"
        value={view}
        // A view switcher always has a view, so ignore clicks that would clear it.
        onValueChange={(next) => next && setView(next)}
        aria-label="View"
      >
        <ToggleGroupItem value="list">
          <List /> List
        </ToggleGroupItem>
        <ToggleGroupItem value="grid">
          <LayoutGrid /> Grid
        </ToggleGroupItem>
        <ToggleGroupItem value="board">
          <Kanban /> Board
        </ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup
        type="multiple"
        variant="outline"
        defaultValue={["bold"]}
        aria-label="Formatting"
      >
        <ToggleGroupItem value="bold" aria-label="Bold">
          <Bold />
        </ToggleGroupItem>
        <ToggleGroupItem value="italic" aria-label="Italic">
          <Italic />
        </ToggleGroupItem>
        <ToggleGroupItem value="underline" aria-label="Underline">
          <Underline />
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}

export function ToggleShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Toggles"
        description="A fill pops in behind a pressed toggle, and it squashes slightly while you press. Two variants and three sizes."
      >
        <ToggleDemo />
      </Demo>
      <Demo
        title="Groups"
        description="In a single-choice group the fill slides to the new choice, and the arrow keys move between items. In a multiple-choice group, like the formatting one, each item pops on its own."
      >
        <GroupsDemo />
      </Demo>
    </div>
  );
}
