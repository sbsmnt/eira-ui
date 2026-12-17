"use client";

import { Button } from "@eira/ui/components/button";
import { Tour, type TourStep } from "@eira/ui/components/tour";
import { Bell, Plus, Search, Settings } from "lucide-react";
import { useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

function Workspace() {
  const [open, setOpen] = useState(false);
  const [finished, setFinished] = useState(false);
  const search = useRef<HTMLDivElement>(null);
  const create = useRef<HTMLButtonElement>(null);
  const alerts = useRef<HTMLButtonElement>(null);
  const settings = useRef<HTMLButtonElement>(null);

  const steps: TourStep[] = [
    {
      title: "Welcome to your workspace",
      description: "A quick look around: four stops, under a minute. Arrow keys work too.",
    },
    {
      target: search,
      title: "Find anything",
      description: "Search projects, files and people from one place.",
    },
    {
      target: create,
      title: "Start something new",
      description: "Create a project, a doc or a board.",
      side: "left",
    },
    {
      target: alerts,
      title: "Stay in the loop",
      description: "Mentions and reviews land here.",
    },
    {
      target: settings,
      title: "Make it yours",
      description: "Change your theme, notifications and shortcuts.",
      side: "top",
    },
  ];

  return (
    <div className="grid w-full gap-4">
      <div className="overflow-hidden rounded-lg border bg-background">
        <div className="flex items-center gap-2 border-b p-3">
          <div
            ref={search}
            className="flex h-9 flex-1 items-center gap-2 rounded-md border px-3 text-sm text-muted-foreground"
          >
            <Search className="size-4" aria-hidden="true" />
            Search
          </div>
          <Button ref={alerts} variant="ghost" size="icon" aria-label="Notifications">
            <Bell />
          </Button>
          <Button ref={create} size="sm">
            <Plus aria-hidden="true" />
            New
          </Button>
        </div>
        <div className="grid gap-2 p-3">
          {["Website refresh", "Q3 planning", "Onboarding flow"].map((name) => (
            <div key={name} className="flex h-10 items-center rounded-md bg-muted px-3 text-sm">
              {name}
            </div>
          ))}
        </div>
        <div className="flex justify-end border-t p-2">
          <Button ref={settings} variant="ghost" size="sm">
            <Settings aria-hidden="true" />
            Settings
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={() => {
            setFinished(false);
            setOpen(true);
          }}
        >
          Take the tour
        </Button>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {finished ? "Tour finished." : ""}
        </p>
      </div>
      <Tour
        steps={steps}
        open={open}
        onOpenChange={setOpen}
        onFinish={() => setFinished(true)}
        labels={{ finish: "Get started" }}
      />
    </div>
  );
}

export function TourShowcase() {
  return (
    <div className="grid gap-6">
      <Demo
        title="A workspace tour"
        description="The spotlight glides between targets as the page scrolls them into view, and the card follows on the side with room. A step without a target centres its card. Escape or the close button ends it early; onFinish runs only on the last step."
      >
        <Workspace />
      </Demo>
    </div>
  );
}
