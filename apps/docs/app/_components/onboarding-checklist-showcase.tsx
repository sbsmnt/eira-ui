"use client";

import { Button } from "@eira/ui/components/button";
import { OnboardingChecklist } from "@eira/ui/components/onboarding-checklist";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function NewWorkspace() {
  const [done, setDone] = useState(["workspace"]);
  const finish = (id: string) => setDone((ids) => [...ids, id]);
  return (
    <div className="grid w-full max-w-sm gap-3">
      <OnboardingChecklist
        title="Set up your workspace"
        steps={[
          { id: "workspace", title: "Create a workspace", done: done.includes("workspace") },
          {
            id: "invite",
            title: "Invite your team",
            description: "They'll get an email with a link to join.",
            action: (
              <Button size="sm" onClick={() => finish("invite")}>
                Invite people
              </Button>
            ),
            done: done.includes("invite"),
          },
          {
            id: "project",
            title: "Start your first project",
            description: "Begin with a template, or from a blank page.",
            action: (
              <Button size="sm" onClick={() => finish("project")}>
                New project
              </Button>
            ),
            done: done.includes("project"),
          },
          {
            id: "calendar",
            title: "Connect your calendar",
            description: "See deadlines next to your meetings.",
            action: (
              <Button size="sm" variant="outline" onClick={() => finish("calendar")}>
                Connect
              </Button>
            ),
            done: done.includes("calendar"),
            optional: true,
          },
        ]}
        complete="Your workspace is ready. You can find all of this again in Settings."
      />
      <Button
        size="sm"
        variant="ghost"
        className="justify-self-center"
        onClick={() => setDone(["workspace"])}
      >
        Start again
      </Button>
    </div>
  );
}

const tasks = [
  { id: "keys", title: "Pick up your keys" },
  { id: "laptop", title: "Set up your laptop" },
  { id: "lunch", title: "Have lunch with your team" },
];

function FirstDay() {
  const [done, setDone] = useState<string[]>(["keys"]);
  return (
    <OnboardingChecklist
      title="Your first day"
      steps={tasks.map((task) => ({ ...task, done: done.includes(task.id) }))}
      onDoneChange={(id, checked) =>
        setDone(checked ? [...done, id] : done.filter((each) => each !== id))
      }
      onDismiss={() => setDone([])}
      complete="That's everything for today. Welcome!"
    />
  );
}

export function OnboardingChecklistShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="A new workspace"
        description="Use the buttons to finish each step. The next one opens by itself, and the last one is worth finishing."
        className="flex min-h-100 items-start justify-center"
      >
        <NewWorkspace />
      </Demo>
      <Demo title="Ticked by hand" description="For things only the person knows they've done.">
        <FirstDay />
      </Demo>
    </div>
  );
}
