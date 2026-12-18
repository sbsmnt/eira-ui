"use client";

import { Badge } from "@eira/ui/components/badge";
import { Kanban, type KanbanColumn } from "@eira/ui/components/kanban";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

type Task = { id: string; title: string; tag: string; owner: string };

const start: KanbanColumn<Task>[] = [
  {
    id: "todo",
    title: "To do",
    items: [
      { id: "t1", title: "Interview five customers", tag: "Research", owner: "AS" },
      { id: "t2", title: "Draft the pricing page", tag: "Design", owner: "CM" },
      { id: "t3", title: "Set up error alerts", tag: "Ops", owner: "DP" },
    ],
  },
  {
    id: "doing",
    title: "In progress",
    items: [
      { id: "t4", title: "Rebuild the checkout form", tag: "Frontend", owner: "BI" },
      { id: "t5", title: "Migrate invoices table", tag: "Backend", owner: "DP" },
    ],
  },
  {
    id: "review",
    title: "In review",
    items: [{ id: "t6", title: "Onboarding emails", tag: "Marketing", owner: "FK" }],
  },
  { id: "done", title: "Done", items: [] },
];

function TaskCard({ task }: { task: Task }) {
  return (
    <span className="grid gap-2.5">
      <span className="font-medium leading-snug">{task.title}</span>
      <span className="flex items-center justify-between">
        <Badge variant="secondary">{task.tag}</Badge>
        <span
          aria-hidden="true"
          className="flex size-6 items-center justify-center rounded-full bg-primary/12 text-[0.625rem] font-semibold text-primary"
        >
          {task.owner}
        </span>
      </span>
    </span>
  );
}

function Board() {
  const [columns, setColumns] = useState(start);
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="grid w-full min-w-0 gap-3">
      <Kanban
        aria-label="Sprint board"
        columns={columns}
        onColumnsChange={setColumns}
        getKey={(task) => task.id}
        getLabel={(task) => task.title}
        renderCard={(task) => <TaskCard task={task} />}
        onCardMove={({ item, to }) =>
          setLast(
            `Saved: “${item.title}” is now in ${columns.find((each) => each.id === to)?.title ?? to}.`,
          )
        }
      />
      <p className="min-h-5 text-xs text-muted-foreground">{last}</p>
    </div>
  );
}

export function KanbanShowcase() {
  return (
    <div className="grid gap-6">
      <Demo
        title="Sprint board"
        description="Drag a card: it lifts and tilts, a gap opens where it will land and the others slide aside. Or focus a card, press Space, move it with the arrow keys (left and right change column) and press Space to drop; Escape puts it back. onCardMove reports each finished move. Pass onCardClick to open a card with a press or Enter."
      >
        <Board />
      </Demo>
    </div>
  );
}
