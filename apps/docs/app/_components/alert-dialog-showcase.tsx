"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@eira/ui/components/alert-dialog";
import { Button } from "@eira/ui/components/button";
import { Switch } from "@eira/ui/components/switch";
import { toast } from "@eira/ui/components/toast";
import { LogOut, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { Demo } from "~/app/_components/demo";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function DeleteDemo() {
  const [fail, setFail] = useState(true);
  const failId = useId();
  return (
    <>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="destructive">
            <Trash2 /> Delete project
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia variant="destructive">
              <Trash2 />
            </AlertDialogMedia>
            <AlertDialogTitle>Delete “eira-ui”?</AlertDialogTitle>
            <AlertDialogDescription>
              The project, its 46 components and their history are removed for everyone. This can’t
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              loadingLabel="Deleting"
              onClick={async () => {
                await wait(1200);
                if (fail) {
                  setFail(false);
                  toast("Couldn’t reach the server. Try again.");
                  throw new Error("offline");
                }
                toast("Project deleted");
              }}
            >
              Delete project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <label htmlFor={failId} className="flex items-center gap-2 text-sm text-muted-foreground">
        <Switch id={failId} size="sm" checked={fail} onCheckedChange={setFail} />
        Fail the first try
      </label>
    </>
  );
}

function SignOutDemo() {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline">
          <LogOut /> Sign out
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out of all devices?</AlertDialogTitle>
          <AlertDialogDescription>
            You’ll need to sign in again on your phone and laptop.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Stay signed in</AlertDialogCancel>
          <AlertDialogAction onClick={() => toast("Signed out everywhere")}>
            Sign out
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function AlertDialogShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Waits for the work"
        description="The action returns a promise, so the dialog stays open with a spinner until it settles. Here the first try fails: the dialog shakes and stays open to try again. Clicking outside only makes it pulse."
      >
        <DeleteDemo />
      </Demo>
      <Demo
        title="A simple confirm"
        description="Without an icon, and with an action that finishes at once. Escape or Cancel closes it, and focus starts on Cancel."
      >
        <SignOutDemo />
      </Demo>
    </div>
  );
}
