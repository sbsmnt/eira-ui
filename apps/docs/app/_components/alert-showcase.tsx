"use client";

import { Alert, AlertActions, AlertDescription, AlertTitle } from "@eira/ui/components/alert";
import { Button } from "@eira/ui/components/button";
import { CircleAlert, CircleCheck, Info, RotateCcw, Sparkles, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const notices = [
  {
    id: "release",
    title: "Eira 0.4 is out",
    description: "Toasts, alerts and an accordion join the components.",
  },
  {
    id: "maintenance",
    title: "Scheduled maintenance",
    description: "Sync pauses on Sunday from 02:00 to 03:00 UTC.",
  },
  {
    id: "tip",
    title: "Tip",
    description: "Press / anywhere to search the docs.",
  },
];

function DismissibleAlerts() {
  const [shown, setShown] = useState(notices);
  return (
    <div className="grid w-full gap-3">
      {shown.map((notice) => (
        <Alert
          key={notice.id}
          variant="info"
          onDismiss={() => setShown((current) => current.filter((item) => item.id !== notice.id))}
        >
          <Sparkles />
          <AlertTitle>{notice.title}</AlertTitle>
          <AlertDescription>{notice.description}</AlertDescription>
        </Alert>
      ))}
      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <span>
          {shown.length === 0 ? "All caught up." : `${shown.length} of ${notices.length} shown`}
        </span>
        <Button
          size="sm"
          variant="outline"
          disabled={shown.length === notices.length}
          onClick={() => setShown(notices)}
        >
          <RotateCcw /> Reset
        </Button>
      </div>
    </div>
  );
}

export function AlertShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Variants"
        description="Neutral and info for notices, success to confirm, warning and destructive for things that need attention. Warnings and errors are announced straight away."
        className="grid gap-3"
      >
        <Alert>
          <Info />
          <AlertTitle>Heads up</AlertTitle>
          <AlertDescription>You can add components with the shadcn CLI.</AlertDescription>
        </Alert>
        <Alert variant="success">
          <CircleCheck />
          <AlertTitle>Domain verified</AlertTitle>
          <AlertDescription>eira.design now points to your site.</AlertDescription>
        </Alert>
        <Alert variant="warning">
          <TriangleAlert />
          <AlertTitle>Your trial ends in 3 days</AlertTitle>
          <AlertDescription>Add a payment method to keep your projects.</AlertDescription>
        </Alert>
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Payment failed</AlertTitle>
          <AlertDescription>
            <p>Your card was declined. Update it to restore access.</p>
          </AlertDescription>
          <AlertActions>
            <Button size="sm" variant="destructive">
              Update card
            </Button>
            <Button size="sm" variant="ghost">
              Contact support
            </Button>
          </AlertActions>
        </Alert>
      </Demo>
      <Demo
        title="Dismissible"
        description="With onDismiss, a close button folds the alert away, and the alerts below slide up to fill the gap."
      >
        <DismissibleAlerts />
      </Demo>
    </div>
  );
}
