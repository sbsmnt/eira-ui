"use client";

import { Badge } from "@eira/ui/components/badge";
import { SortableList } from "@eira/ui/components/sortable-list";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

type Task = { id: string; title: string; tag: string };

const backlog: Task[] = [
  { id: "1", title: "Sketch the onboarding flow", tag: "Design" },
  { id: "2", title: "Fix the flaky login test", tag: "Bug" },
  { id: "3", title: "Write release notes", tag: "Docs" },
  { id: "4", title: "Add dark mode to emails", tag: "Feature" },
  { id: "5", title: "Review the pricing page", tag: "Design" },
];

function Backlog() {
  const [tasks, setTasks] = useState(backlog);
  return (
    <div className="grid w-full max-w-md gap-3">
      <SortableList
        aria-label="Backlog"
        items={tasks}
        onReorder={setTasks}
        getKey={(task) => task.id}
        getLabel={(task) => task.title}
      >
        {(task, index) => (
          <div className="flex items-center gap-3">
            <span className="w-4 text-right text-xs tabular-nums text-muted-foreground">
              {index + 1}
            </span>
            <span className="min-w-0 flex-1 truncate">{task.title}</span>
            <Badge variant="secondary">{task.tag}</Badge>
          </div>
        )}
      </SortableList>
    </div>
  );
}

const colours = [
  { id: "red", name: "Red", hex: "#ef4444" },
  { id: "amber", name: "Amber", hex: "#f59e0b" },
  { id: "green", name: "Green", hex: "#22c55e" },
  { id: "blue", name: "Blue", hex: "#3b82f6" },
  { id: "violet", name: "Violet", hex: "#8b5cf6" },
];

function Palette() {
  const [list, setList] = useState(colours);
  return (
    <SortableList
      aria-label="Palette order"
      axis="x"
      items={list}
      onReorder={setList}
      getKey={(colour) => colour.id}
      getLabel={(colour) => colour.name}
    >
      {(colour) => (
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-4 rounded-full"
            style={{ backgroundColor: colour.hex }}
          />
          {colour.name}
        </span>
      )}
    </SortableList>
  );
}

export function SortableListShowcase() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Demo
        title="Backlog"
        description="Drag a row by its handle and the rest slide out of its way. Or focus a handle, press Space, move with the arrow keys and press Space to drop; Escape puts it back."
      >
        <Backlog />
      </Demo>
      <Demo
        title="In a row"
        description="axis='x' sorts sideways, with the left and right arrow keys."
      >
        <Palette />
      </Demo>
    </div>
  );
}
