"use client";

import { Button } from "@eira/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@eira/ui/components/dialog";
import { Field, FieldError, FieldLabel } from "@eira/ui/components/field";
import { Input } from "@eira/ui/components/input";
import { MultiSelect } from "@eira/ui/components/multi-select";
import { ToggleGroup, ToggleGroupItem } from "@eira/ui/components/toggle";
import { Plus } from "lucide-react";
import { useState } from "react";
import { areas, day, people, type Task } from "./data";

export function NewTask({ onAdd }: { onAdd: (task: Omit<Task, "id">) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [area, setArea] = useState("Programme");
  const [who, setWho] = useState<string[]>([]);
  const [missing, setMissing] = useState(false);

  const add = () => {
    if (!title.trim()) return setMissing(true);
    onAdd({
      title: title.trim(),
      area,
      people: who,
      status: "todo",
      start: day(0),
      end: day(3),
      progress: 0,
      comments: [],
    });
    setOpen(false);
    setTitle("");
    setWho([]);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setMissing(false);
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus /> New task
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            add();
          }}
        >
          <DialogHeader>
            <DialogTitle>New task</DialogTitle>
            <DialogDescription>It starts today. You can move it later.</DialogDescription>
          </DialogHeader>
          <Field invalid={missing}>
            <FieldLabel>Title</FieldLabel>
            <Input
              value={title}
              placeholder="Paint the arrow signs"
              onChange={(event) => {
                setTitle(event.target.value);
                setMissing(false);
              }}
            />
            <FieldError>A task needs a title.</FieldError>
          </Field>
          <Field>
            <FieldLabel>People</FieldLabel>
            <MultiSelect
              options={people.map(({ id, name }) => ({ value: id, label: name }))}
              value={who}
              onValueChange={setWho}
              placeholder="Add someone"
            />
          </Field>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            aria-label="Area"
            value={area}
            onValueChange={(next: string) => next && setArea(next)}
          >
            {areas.map(({ id }) => (
              <ToggleGroupItem key={id} value={id}>
                {id}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <DialogFooter>
            <Button type="submit">Add task</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
