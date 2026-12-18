"use client";

import { Avatar, AvatarFallback, AvatarGroup } from "@eira/ui/components/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@eira/ui/components/breadcrumb";
import { Button } from "@eira/ui/components/button";
import { confetti, prefersReducedMotion } from "@eira/ui/components/confetti";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@eira/ui/components/dropdown-menu";
import {
  type Filter,
  FilterBar,
  type FilterField,
  matchesFilters,
} from "@eira/ui/components/filter-bar";
import { Gantt } from "@eira/ui/components/gantt";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@eira/ui/components/hover-card";
import { InlineEdit } from "@eira/ui/components/inline-edit";
import { Kanban, type KanbanColumn } from "@eira/ui/components/kanban";
import { RichTextEditor } from "@eira/ui/components/rich-text-editor";
import { SegmentedBar } from "@eira/ui/components/segmented-bar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@eira/ui/components/tabs";
import { Toaster, toast } from "@eira/ui/components/toast";
import { cn } from "@eira/ui/lib/utils";
import {
  CalendarDays,
  Columns3,
  Ellipsis,
  FileText,
  Folder,
  GanttChart,
  MessageCircle,
  RotateCcw,
  Shapes,
  UserRound,
  UserRoundCheck,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  areas,
  brief,
  day,
  people,
  personOf,
  type Status,
  shortDate,
  startTasks,
  statuses,
  type Task,
} from "./data";
import { Files } from "./files";
import { NewTask } from "./new-task";
import { TaskSheet } from "./task-sheet";

const fields: FilterField[] = [
  {
    id: "people",
    label: "Person",
    icon: <UserRound />,
    type: "select",
    options: people.map(({ id, name }) => ({ value: id, label: name })),
  },
  {
    id: "area",
    label: "Area",
    icon: <Shapes />,
    type: "select",
    options: areas.map(({ id }) => ({ value: id, label: id })),
  },
  { id: "title", label: "Title", icon: <FileText />, type: "text" },
];

function TaskCard({ task }: { task: Task }) {
  const late = task.status !== "done" && task.end < day(0);
  return (
    <span className="grid gap-3">
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        <span
          className={cn("size-2 rounded-full", areas.find(({ id }) => id === task.area)?.dot)}
        />
        {task.area}
      </span>
      <span className="leading-snug font-medium">{task.title}</span>
      <span className="flex min-h-7 items-center gap-2 text-xs text-muted-foreground">
        <span
          className={cn("flex items-center gap-1.5 whitespace-nowrap", late && "text-destructive")}
        >
          <CalendarDays className="size-3.5" aria-hidden="true" />
          {late && <span className="sr-only">Late: </span>}
          {shortDate(task.end)}
        </span>
        {task.comments.length > 0 && (
          <span className="flex items-center gap-1.5">
            <MessageCircle className="size-3.5" aria-hidden="true" />
            {task.comments.length}
            <span className="sr-only"> comments</span>
          </span>
        )}
        <AvatarGroup size="sm" max={3} className="ml-auto">
          {task.people.map((id) => (
            <Avatar key={id}>
              <AvatarFallback name={personOf(id)?.name ?? id} />
            </Avatar>
          ))}
        </AvatarGroup>
      </span>
    </span>
  );
}

function Team() {
  return (
    <ul aria-label="Team" className="flex gap-1">
      {people.map(({ id, name, role, about }) => (
        <li key={id}>
          <HoverCard>
            <HoverCardTrigger asChild>
              <button
                type="button"
                aria-label={`${name}, ${role}`}
                className="block cursor-default rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Avatar size="sm">
                  <AvatarFallback name={name} />
                </Avatar>
              </button>
            </HoverCardTrigger>
            <HoverCardContent className="flex items-center gap-3">
              <Avatar size="lg">
                <AvatarFallback name={name} />
              </Avatar>
              <div className="text-sm">
                <p className="font-semibold">{name}</p>
                <p className="text-muted-foreground">{role}</p>
                <p className="mt-1">{about}</p>
              </div>
            </HoverCardContent>
          </HoverCard>
        </li>
      ))}
    </ul>
  );
}

export default function Workspace() {
  const [name, setName] = useState("Harbour film nights");
  const [tasks, setTasks] = useState(startTasks);
  const [filters, setFilters] = useState<Filter[]>([]);
  const [opened, setOpened] = useState<string | null>(null);
  // Changes when everything starts over, so the brief and the files do too.
  const [round, setRound] = useState(0);
  const nextId = useRef(1);

  const shown = tasks.filter((task) => matchesFilters(task, filters, fields));
  const columns = statuses.map(({ id, title }) => ({
    id,
    title,
    items: shown.filter((task) => task.status === id),
  }));

  const change = (id: string, next: Partial<Task>) =>
    setTasks((all) => all.map((task) => (task.id === id ? { ...task, ...next } : task)));

  /** Puts the cards on the board back among the ones a filter is hiding. */
  const reorder = (next: KanbanColumn<Task>[]) => {
    const moved = next.flatMap(({ id, items }) =>
      items.map((task) => (task.status === id ? task : { ...task, status: id as Status })),
    );
    const onBoard = new Set(moved.map(({ id }) => id));
    setTasks((all) => {
      let at = 0;
      return all.map((task) => (onBoard.has(task.id) ? (moved[at++] ?? task) : task));
    });
  };

  const add = (task: Omit<Task, "id">) => {
    setTasks((all) => [{ ...task, id: `new-${nextId.current++}` }, ...all]);
    setFilters([]);
    toast.success("Task added", { description: task.title });
  };

  const remove = (task: Task) => {
    const at = tasks.findIndex(({ id }) => id === task.id);
    setOpened(null);
    setTasks((all) => all.filter(({ id }) => id !== task.id));
    toast("Task deleted", {
      description: task.title,
      action: {
        label: "Undo",
        onClick: () => setTasks((all) => [...all.slice(0, at), task, ...all.slice(at)]),
      },
    });
  };

  const onlyMine = () =>
    setFilters([{ id: "mine", field: "people", operator: "is", value: ["nora"] }]);

  const startOver = () => {
    setName("Harbour film nights");
    setTasks(startTasks());
    setFilters([]);
    setRound(round + 1);
  };

  return (
    <div className="flex min-h-[calc(100dvh-var(--strip))] flex-col bg-background">
      <Tabs defaultValue="board" className="flex-1 gap-0">
        <header className="border-b bg-surface">
          <div className="mx-auto grid w-full max-w-384 gap-4 px-4 pt-5 sm:px-6">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>Old Harbour Arts</BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>Summer</BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{name}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <h1 className="mr-auto min-w-0">
                <InlineEdit
                  label="Project name"
                  value={name}
                  onValueChange={setName}
                  validate={(next) => (next.trim() ? null : "A project needs a name.")}
                  className="text-2xl font-semibold tracking-tight"
                />
              </h1>
              <Team />
              <div className="flex items-center gap-2">
                <NewTask onAdd={add} />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon" aria-label="More">
                      <Ellipsis />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuItem onSelect={onlyMine}>
                      <UserRoundCheck /> Show only Nora's tasks
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={startOver}>
                      <RotateCcw /> Start the example over
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            <TabsList aria-label="Views" className="shadow-none">
              <TabsTrigger value="board">
                <Columns3 /> Board
              </TabsTrigger>
              <TabsTrigger value="timeline">
                <GanttChart /> Timeline
              </TabsTrigger>
              <TabsTrigger value="brief">
                <FileText /> Brief
              </TabsTrigger>
              <TabsTrigger value="files">
                <Folder /> Files
              </TabsTrigger>
            </TabsList>
          </div>
        </header>

        <main className="mx-auto w-full max-w-384 flex-1 px-4 py-6 sm:px-6">
          <TabsContent value="board" className="grid grid-cols-[minmax(0,1fr)] gap-6">
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_26rem]">
              <FilterBar
                fields={fields}
                value={filters}
                onValueChange={setFilters}
                label="Filter the tasks"
                locale="en"
              />
              <SegmentedBar
                label="Tasks by status"
                legend="value"
                size="sm"
                locale="en"
                data={statuses.map(({ id, title, color }) => ({
                  name: title,
                  color,
                  value: tasks.filter((task) => task.status === id).length,
                }))}
              />
            </div>
            <Kanban
              aria-label="Tasks"
              columns={columns}
              onColumnsChange={reorder}
              getKey={(task) => task.id}
              getLabel={(task) => task.title}
              renderCard={(task) => <TaskCard task={task} />}
              onCardClick={(task) => setOpened(task.id)}
              onCardMove={({ item, to }) => {
                if (to !== "done") return;
                change(item.id, { progress: 100 });
                if (!prefersReducedMotion()) confetti({ count: 60, origin: { x: 0.85, y: 0.5 } });
              }}
            />
          </TabsContent>
          <TabsContent value="timeline">
            <Gantt
              label={name}
              locale="en"
              maxHeight={640}
              tasks={tasks
                .toSorted((a, b) => +a.start - +b.start)
                .map(({ title, area, ...task }) => ({
                  ...task,
                  name: title,
                  group: area,
                  color: areas.find(({ id }) => id === area)?.color,
                }))}
              onTaskChange={({ id, start, end }) => change(id, { start, end })}
              onTaskClick={({ id }) => setOpened(id)}
            />
          </TabsContent>
          {/* These two stay in place while they're closed, so what you changed is still there. */}
          <TabsContent value="brief" forceMount className="data-[state=inactive]:hidden">
            <RichTextEditor
              key={round}
              label="Brief"
              defaultValue={brief}
              toolbar="both"
              className="mx-auto max-w-3xl"
              contentClassName="min-h-96 p-6 sm:p-8"
            />
          </TabsContent>
          <TabsContent value="files" forceMount className="data-[state=inactive]:hidden">
            <Files key={round} />
          </TabsContent>
        </main>
      </Tabs>
      <TaskSheet
        task={tasks.find(({ id }) => id === opened) ?? null}
        onChange={change}
        onDelete={remove}
        onClose={() => setOpened(null)}
      />
      <Toaster />
    </div>
  );
}
