"use client";

import { Gantt, type GanttTask } from "@eira/ui/components/gantt";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

/** A day counted from today, so the demo is always under way. */
function day(offset: number) {
  const date = new Date();
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
}

const launch = (): GanttTask[] => [
  {
    id: "research",
    group: "Design",
    name: "Talk to customers",
    start: day(-9),
    end: day(-5),
    progress: 100,
    color: "violet",
  },
  {
    id: "wireframes",
    group: "Design",
    name: "Wireframes",
    start: day(-4),
    end: day(-1),
    progress: 100,
    color: "violet",
    after: ["research"],
  },
  {
    id: "visuals",
    group: "Design",
    name: "Visual design",
    start: day(0),
    end: day(5),
    progress: 40,
    color: "violet",
    after: ["wireframes"],
  },
  {
    id: "api",
    group: "Build",
    name: "Orders API",
    start: day(0),
    end: day(4),
    progress: 55,
    color: "blue",
    after: ["wireframes"],
  },
  {
    id: "screens",
    group: "Build",
    name: "Checkout screens",
    start: day(6),
    end: day(12),
    progress: 0,
    color: "blue",
    after: ["visuals", "api"],
  },
  {
    id: "testing",
    group: "Release",
    name: "Testing",
    start: day(13),
    end: day(16),
    progress: 0,
    color: "amber",
    after: ["screens"],
  },
  {
    id: "launch",
    group: "Release",
    name: "Launch",
    start: day(18),
    end: day(18),
    milestone: true,
    color: "green",
    after: ["testing"],
  },
];

function Plan() {
  const [tasks, setTasks] = useState(launch);
  return (
    <Gantt
      label="New checkout"
      tasks={tasks}
      onTaskChange={(next) =>
        setTasks((all) => all.map((task) => (task.id === next.id ? next : task)))
      }
    />
  );
}

const year: GanttTask[] = [
  { id: "a", name: "Brand refresh", start: new Date(2026, 0, 12), end: new Date(2026, 2, 20) },
  {
    id: "b",
    name: "New website",
    start: new Date(2026, 2, 23),
    end: new Date(2026, 6, 10),
    color: "blue",
    after: ["a"],
  },
  {
    id: "c",
    name: "Mobile app",
    start: new Date(2026, 4, 4),
    end: new Date(2026, 9, 16),
    color: "green",
  },
  {
    id: "d",
    name: "Annual event",
    start: new Date(2026, 10, 5),
    end: new Date(2026, 10, 5),
    color: "rose",
    milestone: true,
    after: ["c"],
  },
];

export function GanttShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="A plan to work on"
        description="Drag a bar to move it, or an end to stretch it. An arrow turns red when a task starts before what it waits for is done. Alt and the arrow keys do the same from the keyboard."
        className="block"
      >
        <Plan />
      </Demo>
      <Demo
        title="A year at a glance"
        description="Zoomed out to months, and read-only because it has no onTaskChange."
        className="block"
      >
        <Gantt label="2026" tasks={year} defaultZoom="month" />
      </Demo>
    </div>
  );
}
