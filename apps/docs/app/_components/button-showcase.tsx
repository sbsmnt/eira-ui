"use client";

import { Button } from "@eira/ui/components/button";
import { spring } from "@eira/ui/lib/motion";
import {
  ArrowRight,
  Bell,
  Check,
  Download,
  ExternalLink,
  Heart,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const variants = ["primary", "secondary", "outline", "ghost", "destructive", "link"] as const;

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
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        wide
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
        wide
        title="Icon motion"
        description='Hover or tab to a button. Lucide icons pick a motion from their name: arrows nudge, gears turn, bells and bins wiggle, everything else pops. Change it with data-icon-motion, or turn it off with data-icon-motion="none".'
      >
        <Button variant="outline">
          Continue <ArrowRight />
        </Button>
        <Button variant="outline">
          <Download /> Download
        </Button>
        <Button variant="outline">
          Docs <ExternalLink />
        </Button>
        <Button variant="outline">
          <Settings /> Settings
        </Button>
        <Button variant="outline">
          <RefreshCw /> Refresh
        </Button>
        <Button variant="outline">
          <Bell /> Notify me
        </Button>
        <Button variant="outline">
          <Trash2 /> Delete
        </Button>
        <Button variant="outline">
          <Heart /> Like
        </Button>
        <Button variant="outline" data-icon-motion="none">
          <Sparkles /> No motion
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
            View on GitHub <ExternalLink />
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
