"use client";

import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A keyboard key, for shortcuts in menus, tooltips and help text.
 *
 *   <KbdGroup><Kbd>⌘</Kbd><Kbd>K</Kbd></KbdGroup>
 *
 * With `listen`, the key presses down whenever that key is pressed on the keyboard, which
 * helps when teaching a shortcut. Symbols such as ⌘, ⇧, ⌥, ⌃, ↵ and Esc map to their keys.
 */

const kbdVariants = cva(
  [
    "inline-flex min-w-[1.6em] shrink-0 items-center justify-center rounded-[0.3em] border border-b-2 bg-surface px-[0.4em] font-sans font-medium text-muted-foreground select-none",
    "transition-[translate,border-bottom-width,background-color,color] duration-(--duration-instant) ease-(--ease-smooth)",
    "data-pressed:translate-y-px data-pressed:border-b data-pressed:bg-accent data-pressed:text-accent-foreground",
  ],
  {
    variants: {
      size: {
        sm: "h-5 text-[0.6875rem]",
        md: "h-6 text-xs",
        lg: "h-7 text-sm",
      },
    },
    defaultVariants: { size: "sm" },
  },
);

const symbolKeys: Record<string, string> = {
  "⌘": "meta",
  cmd: "meta",
  "⇧": "shift",
  "⌥": "alt",
  opt: "alt",
  "⌃": "control",
  ctrl: "control",
  "↵": "enter",
  "⏎": "enter",
  esc: "escape",
  "⌫": "backspace",
  "⇥": "tab",
  "␣": " ",
  space: " ",
  "↑": "arrowup",
  "↓": "arrowdown",
  "←": "arrowleft",
  "→": "arrowright",
};

const textOf = (node: React.ReactNode): string =>
  typeof node === "string" || typeof node === "number"
    ? String(node)
    : Array.isArray(node)
      ? node.map(textOf).join("")
      : "";

type KbdProps = React.ComponentProps<"kbd"> &
  VariantProps<typeof kbdVariants> & {
    /**
     * Press the key down while this key is held. `true` listens for the key's own label; a
     * string names the key instead, as `KeyboardEvent.key` spells it (e.g. "Enter").
     */
    listen?: boolean | string;
  };

function Kbd({ className, size, listen, children, ...props }: KbdProps) {
  const [pressed, setPressed] = React.useState(false);
  const label = textOf(children).trim().toLowerCase();
  const key = typeof listen === "string" ? listen.toLowerCase() : (symbolKeys[label] ?? label);

  React.useEffect(() => {
    if (!listen || !key) return;
    const matches = (event: KeyboardEvent) => event.key.toLowerCase() === key;
    const down = (event: KeyboardEvent) => {
      if (matches(event)) setPressed(true);
    };
    const up = (event: KeyboardEvent) => {
      // Holding ⌘ swallows other keys' keyup on macOS, so letting go of it releases them all.
      if (matches(event) || event.key === "Meta") setPressed(false);
    };
    const release = () => setPressed(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
  }, [listen, key]);

  return (
    <kbd
      data-slot="kbd"
      data-pressed={pressed || undefined}
      className={cn(kbdVariants({ size }), className)}
      {...props}
    >
      {children}
    </kbd>
  );
}

/** Keys pressed together, e.g. ⌘ and K. */
function KbdGroup({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="kbd-group"
      className={cn("inline-flex items-center gap-1", className)}
      {...props}
    />
  );
}

export { Kbd, KbdGroup, type KbdProps, kbdVariants };
