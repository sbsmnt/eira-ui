"use client";

import { Button } from "@eira/ui/components/button";
import { spring } from "@eira/ui/lib/motion";
import { ArrowRight, Check, Download, Plus, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

const variants = ["primary", "secondary", "outline", "ghost", "destructive", "link"] as const;

function Demo({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border bg-surface p-6 shadow-xs">
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      <div className="mt-6 flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

function SaveDemo() {
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");

  function save() {
    setState("saving");
    setTimeout(() => {
      setState("saved");
      setTimeout(() => setState("idle"), 1600);
    }, 1400);
  }

  return (
    <Button loading={state === "saving"} loadingLabel="Saving" onClick={save} className="min-w-32">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={state === "saved" ? "saved" : "save"}
          initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
          transition={spring.smooth}
          className="inline-flex items-center gap-2"
        >
          {state === "saved" ? (
            <>
              <Check /> Saved
            </>
          ) : (
            "Save changes"
          )}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}

export function ButtonShowcase() {
  return (
    <div className="grid gap-6">
      <Demo
        title="Variants"
        description="Six variants for every level of emphasis. Press and hold to feel the spring."
      >
        {variants.map((variant) => (
          <Button key={variant} variant={variant} className="capitalize">
            {variant}
          </Button>
        ))}
      </Demo>

      <Demo title="Sizes" description="Small, medium, large and a square icon button.">
        <Button size="sm">Small</Button>
        <Button size="md">Medium</Button>
        <Button size="lg">Large</Button>
        <Button size="icon" variant="outline" aria-label="Add item">
          <Plus />
        </Button>
      </Demo>

      <Demo title="With icons" description="Icons are sized by the button and never block clicks.">
        <Button>
          <Download /> Download
        </Button>
        <Button variant="secondary">
          Continue <ArrowRight />
        </Button>
        <Button variant="destructive">
          <Trash2 /> Delete
        </Button>
      </Demo>

      <Demo
        title="Loading"
        description="The spinner pops in over the label, so the button keeps its width. Clicks are ignored while it's busy."
      >
        <SaveDemo />
        <Button variant="outline" loading>
          Fetching data
        </Button>
      </Demo>

      <Demo
        title="As a link"
        description="asChild passes the button styles to its child, here an anchor."
      >
        <Button asChild variant="outline">
          <a href="https://github.com/sbsmnt/eira-ui" target="_blank" rel="noreferrer">
            View on GitHub <ArrowRight />
          </a>
        </Button>
      </Demo>

      <Demo title="Disabled" description="Faded and unclickable.">
        <Button disabled>Primary</Button>
        <Button disabled variant="outline">
          Outline
        </Button>
      </Demo>
    </div>
  );
}
