"use client";

import { Button } from "@eira/ui/components/button";
import { Checkbox } from "@eira/ui/components/checkbox";
import { Input } from "@eira/ui/components/input";
import { List, ListItem } from "@eira/ui/components/list";
import { cn } from "@eira/ui/lib/utils";
import { ArrowDownWideNarrow, Plus, Shuffle, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

type Todo = { id: number; text: string; done: boolean };

function TodoDemo() {
  const [todos, setTodos] = useState<Todo[]>([
    { id: 1, text: "Sketch the Tabs indicator", done: true },
    { id: 2, text: "Write the List docs", done: false },
    { id: 3, text: "Swipe this one away", done: false },
  ]);
  const [draft, setDraft] = useState("");
  const nextId = useRef(4);
  const inputId = useId();
  const remove = (id: number) => setTodos((all) => all.filter((todo) => todo.id !== id));
  const left = todos.filter((todo) => !todo.done).length;

  return (
    <div className="grid w-full gap-3">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const text = draft.trim();
          if (!text) return;
          setTodos((all) => [{ id: nextId.current++, text, done: false }, ...all]);
          setDraft("");
        }}
      >
        <label htmlFor={inputId} className="sr-only">
          New task
        </label>
        <Input
          id={inputId}
          size="sm"
          placeholder="Add a task…"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button type="submit" size="sm" aria-label="Add task">
          <Plus />
        </Button>
      </form>
      <List aria-label="Tasks" className="rounded-lg border">
        {todos.map((todo) => (
          <ListItem
            key={todo.id}
            onDismiss={() => remove(todo.id)}
            className="border-b last:border-b-0"
            contentClassName="flex items-center gap-3 bg-surface px-3 py-2.5"
          >
            <Checkbox
              aria-label={todo.text}
              checked={todo.done}
              onCheckedChange={(checked) =>
                setTodos((all) =>
                  all.map((t) => (t.id === todo.id ? { ...t, done: checked === true } : t)),
                )
              }
            />
            <span
              className={cn(
                "flex-1 text-sm transition-colors duration-(--duration-base)",
                todo.done && "text-muted-foreground line-through",
              )}
            >
              {todo.text}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label={`Remove “${todo.text}”`}
              onClick={() => remove(todo.id)}
            >
              <X />
            </Button>
          </ListItem>
        ))}
      </List>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {todos.length === 0 ? "All clear." : `${left} of ${todos.length} left`}
      </p>
    </div>
  );
}

const players = [
  { name: "Ada", score: 92 },
  { name: "Grace", score: 87 },
  { name: "Alan", score: 78 },
  { name: "Katherine", score: 95 },
  { name: "Margaret", score: 81 },
];

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

function ReorderDemo() {
  const [rows, setRows] = useState(players);
  return (
    <div className="grid w-full gap-3">
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => setRows((all) => shuffle(all))}>
          <Shuffle /> Shuffle
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setRows((all) => [...all].sort((a, b) => b.score - a.score))}
        >
          <ArrowDownWideNarrow /> Sort by score
        </Button>
      </div>
      <List aria-label="Leaderboard" animateOnMount className="gap-1.5">
        {rows.map((row, index) => (
          <ListItem
            key={row.name}
            index={index}
            contentClassName="flex items-center gap-3 rounded-md bg-muted/60 px-3 py-2 text-sm"
          >
            <span className="w-4 text-muted-foreground tabular-nums">{index + 1}</span>
            <span className="flex-1 font-medium">{row.name}</span>
            <span className="tabular-nums">{row.score}</span>
          </ListItem>
        ))}
      </List>
    </div>
  );
}

export function ListShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Add, remove and swipe"
        description="New tasks grow into place and removed ones collapse away. Swipe a task sideways to remove it, or use its × button."
      >
        <TodoDemo />
      </Demo>
      <Demo
        title="Reorder"
        description="When the order changes, items glide to their new places. With animateOnMount, the first items arrive one after another."
      >
        <ReorderDemo />
      </Demo>
    </div>
  );
}
