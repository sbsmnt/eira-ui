"use client";

import { CopyButton } from "@eira/ui/components/copy-button";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const key = "demo_key_7f3k9q2m8x1v4b6n0p5r2w";

function ApiKey() {
  const [shown, setShown] = useState(false);
  return (
    <div className="grid w-full max-w-md grid-cols-[minmax(0,1fr)] gap-4 rounded-xl border bg-surface p-5">
      <div>
        <p className="font-medium">Secret key</p>
        <p className="text-sm text-muted-foreground">
          Use it on your server only. Keep it out of your code.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <code className="flex h-8 min-w-0 flex-1 items-center truncate rounded-md border bg-muted px-2.5 font-mono text-xs">
          {shown ? key : `demo_key_${"•".repeat(18)}${key.slice(-4)}`}
        </code>
        <button
          type="button"
          onClick={() => setShown(!shown)}
          className="h-8 rounded-md px-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          {shown ? "Hide" : "Reveal"}
        </button>
        <CopyButton value={key} label="Copy key" showLabel variant="outline" />
      </div>
    </div>
  );
}

const commands = [
  { manager: "pnpm", command: "pnpm dlx shadcn@latest add @eira/copy-button" },
  { manager: "npm", command: "npx shadcn@latest add @eira/copy-button" },
  { manager: "bun", command: "bunx --bun shadcn@latest add @eira/copy-button" },
];

const swatches = [
  { name: "Lagoon", hex: "#0EA5A4" },
  { name: "Ember", hex: "#F97316" },
  { name: "Orchid", hex: "#C026D3" },
  { name: "Slate", hex: "#475569" },
];

export function CopyButtonShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Secret key"
        description="With showLabel, the label rolls to Copied while the icon turns into a drawn check. The key is copied whole, even while it's hidden."
      >
        <ApiKey />
      </Demo>
      <Demo
        title="Icon only"
        description="Without a visible label, a Copied bubble pops above the button. Screen readers hear the outcome either way."
      >
        <ul className="grid w-full max-w-lg divide-y rounded-lg border bg-surface">
          {commands.map(({ manager, command }) => (
            <li key={manager} className="flex items-center gap-3 py-1.5 pr-1.5 pl-3">
              <span className="w-10 text-xs text-muted-foreground">{manager}</span>
              <code className="min-w-0 flex-1 truncate font-mono text-xs">{command}</code>
              <CopyButton value={command} label={`Copy the ${manager} command`} />
            </li>
          ))}
        </ul>
      </Demo>
      <Demo title="Palette" description="Small buttons on each swatch, copying its hex value.">
        <div className="grid w-full max-w-lg grid-cols-2 gap-3 sm:grid-cols-4">
          {swatches.map((swatch) => (
            <div key={swatch.hex} className="rounded-lg border bg-surface">
              <div
                className="h-16 rounded-t-[calc(var(--radius-lg)-1px)]"
                style={{ background: swatch.hex }}
              />
              <div className="flex items-center justify-between py-1 pr-1 pl-2.5">
                <div className="text-xs">
                  <p className="font-medium">{swatch.name}</p>
                  <p className="font-mono text-muted-foreground">{swatch.hex}</p>
                </div>
                <CopyButton value={swatch.hex} label={`Copy ${swatch.name}`} />
              </div>
            </div>
          ))}
        </div>
      </Demo>
      <Demo
        title="When copying fails"
        description="value can be a function, sync or async, called at the moment of copying. If it throws, or the browser refuses, the button shakes and says so."
      >
        <div className="flex flex-wrap items-center justify-center gap-3">
          <CopyButton
            value={async () => `Shared at ${new Date().toLocaleTimeString()}`}
            label="Copy the time"
            showLabel
            variant="outline"
          />
          <CopyButton
            value={async () => {
              throw new Error("The link expired");
            }}
            label="Copy an expired link"
            showLabel
            variant="outline"
          />
        </div>
      </Demo>
    </div>
  );
}
