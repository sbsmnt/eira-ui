"use client";

import { Avatar, AvatarFallback } from "@eira/ui/components/avatar";
import { Button } from "@eira/ui/components/button";
import { DateRangePicker } from "@eira/ui/components/date-picker";
import { Field, FieldLabel } from "@eira/ui/components/field";
import { InlineEdit } from "@eira/ui/components/inline-edit";
import { MentionInput } from "@eira/ui/components/mention-input";
import { MultiSelect } from "@eira/ui/components/multi-select";
import { Reactions } from "@eira/ui/components/reactions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@eira/ui/components/select";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@eira/ui/components/sheet";
import { Slider } from "@eira/ui/components/slider";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { people, personOf, type Status, statuses, type Task } from "./data";

const everyone = people.map(({ id, name, role }) => ({
  value: id,
  label: name,
  description: role,
}));
const mentions = {
  "@": people.map(({ id, name, role }) => ({ id, label: name, description: role })),
};

function Comments({ task, onChange }: { task: Task; onChange: (change: Partial<Task>) => void }) {
  const [text, setText] = useState("");
  const send = () => {
    const words = text.trim();
    if (!words) return;
    const id = `${task.id}-${task.comments.length}-${words.length}`;
    onChange({ comments: [...task.comments, { id, by: "nora", text: words, reactions: [] }] });
    setText("");
  };
  return (
    <section aria-label="Comments" className="grid gap-4 border-t pt-6">
      <h3 className="text-sm font-semibold">Comments</h3>
      {task.comments.length > 0 && (
        <ul className="grid gap-4">
          {task.comments.map(({ id, by, text: words, reactions }) => (
            <li key={id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 text-sm">
              <Avatar size="sm">
                <AvatarFallback name={personOf(by)?.name ?? by} />
              </Avatar>
              <div className="grid gap-1.5">
                <p className="font-medium">{personOf(by)?.name}</p>
                <p className="whitespace-pre-wrap">{words}</p>
                <Reactions
                  size="sm"
                  value={reactions}
                  onValueChange={(next) =>
                    onChange({
                      comments: task.comments.map((each) =>
                        each.id === id ? { ...each, reactions: next } : each,
                      ),
                    })
                  }
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      <form
        className="grid justify-items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <MentionInput
          aria-label="Your comment"
          placeholder="Write a comment. Type @ to mention someone."
          value={text}
          sources={mentions}
          onValueChange={setText}
        />
        <Button type="submit" size="sm" disabled={!text.trim()}>
          Comment
        </Button>
      </form>
    </section>
  );
}

export function TaskSheet({
  task,
  onChange,
  onDelete,
  onClose,
}: {
  task: Task | null;
  onChange: (id: string, change: Partial<Task>) => void;
  onDelete: (task: Task) => void;
  onClose: () => void;
}) {
  // Keeps showing the last one while the sheet slides away.
  const [last, setLast] = useState(task);
  if (task && task !== last) setLast(task);
  return (
    <Sheet open={task !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent>
        {last && (
          <>
            <SheetHeader>
              <SheetTitle className="sr-only">{last.title}</SheetTitle>
              <InlineEdit
                label="Title"
                value={last.title}
                onValueChange={(title) => onChange(last.id, { title })}
                validate={(title) => (title.trim() ? null : "A task needs a title.")}
                className="text-lg font-semibold"
              />
              <SheetDescription>{last.area}</SheetDescription>
            </SheetHeader>
            <SheetBody key={last.id} className="grid content-start gap-6">
              <Field>
                <FieldLabel>Status</FieldLabel>
                <Select
                  value={last.status}
                  onValueChange={(status) => onChange(last.id, { status: status as Status })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statuses.map(({ id, title }) => (
                      <SelectItem key={id} value={id}>
                        {title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel>People</FieldLabel>
                <MultiSelect
                  options={everyone}
                  value={last.people}
                  onValueChange={(next) => onChange(last.id, { people: next })}
                  placeholder="Add someone"
                />
              </Field>
              {!last.milestone && (
                <>
                  <Field>
                    <FieldLabel>From and to</FieldLabel>
                    <DateRangePicker
                      value={{ from: last.start, to: last.end }}
                      onValueChange={({ from, to }) => {
                        if (from) onChange(last.id, { start: from, end: to ?? from });
                      }}
                    />
                  </Field>
                  <div className="grid gap-3">
                    <div className="flex justify-between text-sm font-medium">
                      <span id="task-progress">Progress</span>
                      <span className="text-muted-foreground tabular-nums">{last.progress}%</span>
                    </div>
                    <Slider
                      aria-labelledby="task-progress"
                      value={[last.progress]}
                      step={5}
                      formatValue={(value) => `${value}%`}
                      onValueChange={([progress = 0]) => onChange(last.id, { progress })}
                    />
                  </div>
                </>
              )}
              <Comments task={last} onChange={(change) => onChange(last.id, change)} />
            </SheetBody>
            <SheetFooter>
              <Button variant="ghost" onClick={() => onDelete(last)}>
                <Trash2 /> Delete
              </Button>
              <SheetClose asChild>
                <Button variant="outline">Close</Button>
              </SheetClose>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
