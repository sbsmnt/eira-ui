"use client";

import { Button } from "@eira/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@eira/ui/components/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@eira/ui/components/field";
import { Input } from "@eira/ui/components/input";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function RenameDemo() {
  const [name, setName] = useState("Eira docs");
  const [draft, setDraft] = useState(name);
  const [open, setOpen] = useState(false);
  const [tried, setTried] = useState(false);
  const invalid = tried && draft.trim() === "";

  return (
    <div className="flex items-center gap-3">
      <p className="text-sm">
        Project: <span className="font-medium">{name}</span>
      </p>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) {
            setDraft(name);
            setTried(false);
          }
        }}
      >
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <Pencil /> Rename
          </Button>
        </DialogTrigger>
        <DialogContent size="sm">
          <form
            noValidate
            className="grid gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              setTried(true);
              if (draft.trim() === "") return;
              setName(draft.trim());
              setOpen(false);
            }}
          >
            <DialogHeader>
              <DialogTitle>Rename project</DialogTitle>
              <DialogDescription>
                The new name shows everywhere the project appears.
              </DialogDescription>
            </DialogHeader>
            <Field invalid={invalid} required>
              <FieldLabel>Name</FieldLabel>
              <Input value={draft} onChange={(event) => setDraft(event.target.value)} />
              <FieldDescription>Short and recognisable works best.</FieldDescription>
              <FieldError>Give the project a name.</FieldError>
            </Field>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="ghost">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DeleteDemo() {
  const [deleted, setDeleted] = useState(false);
  return (
    <div className="flex items-center gap-3">
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="destructive" size="sm" disabled={deleted}>
            <Trash2 /> Delete workspace
          </Button>
        </DialogTrigger>
        <DialogContent size="sm" dismissible={false} showCloseButton={false} role="alertdialog">
          <DialogHeader className="pr-0">
            <DialogTitle>Delete this workspace?</DialogTitle>
            <DialogDescription>
              Its 14 projects and their history go with it. This can't be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Keep it</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button variant="destructive" onClick={() => setDeleted(true)}>
                Delete
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {deleted && (
        <Button variant="link" size="sm" onClick={() => setDeleted(false)}>
          Reset demo
        </Button>
      )}
    </div>
  );
}

export function DialogShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Form"
        description="It rises in over a dimmed page and puts focus in the first field. Escape, a click outside or × closes it, and focus goes back to the button."
      >
        <RenameDemo />
      </Demo>
      <Demo
        title="Needs an answer"
        description="With dismissible={false}, clicking outside or pressing Escape makes the dialog pulse instead of closing, so the choice has to be made with its buttons."
      >
        <DeleteDemo />
      </Demo>
    </div>
  );
}
