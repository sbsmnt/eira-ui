"use client";

import { Button } from "@eira/ui/components/button";
import { Field, FieldLabel } from "@eira/ui/components/field";
import { Input } from "@eira/ui/components/input";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  type SheetSide,
  SheetTitle,
  SheetTrigger,
} from "@eira/ui/components/sheet";
import { Textarea } from "@eira/ui/components/textarea";
import { toast } from "@eira/ui/components/toast";
import { Demo } from "~/app/_components/demo";

function ProfileSheet({ side }: { side: SheetSide }) {
  return (
    <Sheet side={side}>
      <SheetTrigger asChild>
        <Button variant="outline">
          {side === "right" ? "Edit profile" : "Open from the left"}
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Edit profile</SheetTitle>
          <SheetDescription>Changes show on your public page.</SheetDescription>
        </SheetHeader>
        <SheetBody className="grid content-start gap-5">
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input defaultValue="Alex Rivera" />
          </Field>
          <Field>
            <FieldLabel>Handle</FieldLabel>
            <Input defaultValue="@alexr" />
          </Field>
          <Field>
            <FieldLabel>Bio</FieldLabel>
            <Textarea defaultValue="Designing components that feel alive." />
          </Field>
        </SheetBody>
        <SheetFooter>
          <SheetClose asChild>
            <Button variant="outline">Cancel</Button>
          </SheetClose>
          <SheetClose asChild>
            <Button onClick={() => toast("Profile saved")}>Save</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function SheetShowcase() {
  return (
    <Demo
      title="Side panel"
      description="Sheet slides in from the right by default; side picks another edge. It's Drawer under shadcn's names, so you can also drag or flick it back to close."
    >
      <ProfileSheet side="right" />
      <ProfileSheet side="left" />
    </Demo>
  );
}
