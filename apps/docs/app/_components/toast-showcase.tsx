"use client";

import { Button } from "@eira/ui/components/button";
import { Toaster, type ToastPosition, toast } from "@eira/ui/components/toast";
import { ToggleGroup, ToggleGroupItem } from "@eira/ui/components/toggle";
import { useId, useState } from "react";
import { Demo } from "~/app/_components/demo";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let uploads = 0;

function deploy() {
  // Every third deploy fails, to show the error state.
  uploads += 1;
  const fails = uploads % 3 === 0;
  return wait(1800).then(() => {
    if (fails) throw new Error("Build step timed out");
    return { url: "eira-docs.vercel.app" };
  });
}

const vertical = [
  { value: "top", label: "Top" },
  { value: "bottom", label: "Bottom" },
] as const;

const horizontal = [
  { value: "left", label: "Left" },
  { value: "center", label: "Centre" },
  { value: "right", label: "Right" },
] as const;

/** A labelled row of options where exactly one is always chosen. */
function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <span id={id} className="text-sm font-medium">
        {label}
      </span>
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        aria-labelledby={id}
        value={value}
        // Ignore clicks that would leave nothing chosen.
        onValueChange={(next: string) => next && onChange(next as T)}
      >
        {options.map((option) => (
          <ToggleGroupItem key={option.value} value={option.value}>
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

export function ToastShowcase() {
  const [edge, setEdge] = useState<"top" | "bottom">("bottom");
  const [side, setSide] = useState<"left" | "center" | "right">("right");
  const position = `${edge}-${side}` as ToastPosition;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Toaster position={position} />
      <Demo
        title="Variants"
        description="Send a few in a row: they stack, the older ones tucked behind. Hover the stack to fan it out, or swipe a toast sideways to dismiss it."
      >
        <Button variant="outline" onClick={() => toast("Draft saved")}>
          Default
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            toast.success("Invite sent", { description: "Ada will get an email shortly." })
          }
        >
          Success
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            toast.info("New version available", { description: "Refresh to get the latest docs." })
          }
        >
          Info
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            toast.warning("Storage almost full", { description: "You've used 92% of 10 GB." })
          }
        >
          Warning
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            toast.error("Couldn't upload report.pdf", {
              description: "The file is larger than 25 MB.",
            })
          }
        >
          Error
        </Button>
      </Demo>
      <Demo
        title="Actions and promises"
        description="Undo with an action button. A promise toast turns from loading into its result, and the timer starts only then."
      >
        <Button
          variant="outline"
          onClick={() =>
            toast("Conversation archived", {
              action: { label: "Undo", onClick: () => toast.success("Conversation restored") },
            })
          }
        >
          With undo
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            toast.promise(deploy, {
              loading: "Deploying…",
              success: (result) => `Deployed to ${result.url}`,
              error: (error) => (error instanceof Error ? error.message : "Deploy failed"),
            })
          }
        >
          Deploy
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            toast("Recording", {
              description: "Stays until you close it.",
              duration: Number.POSITIVE_INFINITY,
            })
          }
        >
          Until closed
        </Button>
        <Button variant="ghost" onClick={() => toast.dismiss()}>
          Clear all
        </Button>
      </Demo>
      <Demo
        title="Position"
        description="Toasts enter from the nearest edge and stack away from it."
        className="grid gap-4 sm:grid-cols-[auto_1fr_auto] sm:items-end"
      >
        <Choice label="Edge" value={edge} options={vertical} onChange={setEdge} />
        <Choice label="Side" value={side} options={horizontal} onChange={setSide} />
        <Button
          onClick={() =>
            toast("Hello from here", {
              description: `Showing ${edge} ${side === "center" ? "centre" : side}.`,
            })
          }
        >
          Show toast
        </Button>
      </Demo>
    </div>
  );
}
