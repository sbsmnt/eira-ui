"use client";

import { Button } from "@eira/ui/components/button";
import { Field, FieldLabel } from "@eira/ui/components/field";
import { Input } from "@eira/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@eira/ui/components/popover";
import { Switch } from "@eira/ui/components/switch";
import { Check, Copy, Share2, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function ShareDemo() {
  const [copied, setCopied] = useState(false);
  const link = "https://eira.design/s/9f14c4e";
  return (
    <Popover onOpenChange={() => setCopied(false)}>
      <PopoverTrigger asChild>
        <Button variant="outline">
          <Share2 /> Share
        </Button>
      </PopoverTrigger>
      <PopoverContent aria-label="Share" className="grid w-80 gap-3">
        <div>
          <p className="font-medium">Share this page</p>
          <p className="text-xs text-muted-foreground">Anyone with the link can view it.</p>
        </div>
        <div className="flex gap-2">
          <Input
            size="sm"
            readOnly
            value={link}
            aria-label="Link"
            onFocus={(e) => e.target.select()}
          />
          <Button
            size="sm"
            onClick={() => {
              navigator.clipboard?.writeText(link);
              setCopied(true);
            }}
          >
            {copied ? <Check /> : <Copy />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function FiltersDemo() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Display options">
          <SlidersHorizontal />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label="Display options"
        side="right"
        align="start"
        className="grid w-60 gap-3"
      >
        <p className="font-medium">Display</p>
        {["Show completed", "Compact rows", "Group by owner"].map((label, index) => (
          <Field key={label} className="grid-cols-[1fr_auto] items-center">
            <FieldLabel className="font-normal">{label}</FieldLabel>
            <Switch size="sm" defaultChecked={index === 0} />
          </Field>
        ))}
      </PopoverContent>
    </Popover>
  );
}

export function PopoverShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Share"
        description="Springs open from the trigger and fades out on close. Escape or a click outside closes it, and focus goes back to the trigger."
      >
        <ShareDemo />
      </Demo>
      <Demo
        title="Side and alignment"
        description="Opens on any side and flips when there isn't room. This one opens to the right, aligned to the top."
      >
        <FiltersDemo />
      </Demo>
    </div>
  );
}
