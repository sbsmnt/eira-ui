"use client";

import { CodeBlockCopyButton } from "@eira/ui/components/code-block";
import { spring } from "@eira/ui/lib/motion";
import { cn } from "@eira/ui/lib/utils";
import { LayoutGroup, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";

const managers = {
  pnpm: "pnpm dlx shadcn@latest add",
  npm: "npx shadcn@latest add",
  yarn: "yarn dlx shadcn@latest add",
  bun: "bunx --bun shadcn@latest add",
} as const;

type Manager = keyof typeof managers;

const storageKey = "eira-package-manager";
const changeEvent = "eira-package-manager-change";

function isManager(value: unknown): value is Manager {
  return typeof value === "string" && value in managers;
}

function read(): Manager {
  try {
    const stored = localStorage.getItem(storageKey);
    return isManager(stored) ? stored : "pnpm";
  } catch {
    return "pnpm";
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(changeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The package manager picked in any install block, shared by all of them and remembered. */
function usePackageManager() {
  const manager = React.useSyncExternalStore(subscribe, read, () => "pnpm" as const);
  const choose = React.useCallback((next: Manager) => {
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // Private mode: the choice just isn't remembered.
    }
    window.dispatchEvent(new Event(changeEvent));
  }, []);
  return [manager, choose] as const;
}

/** How to add one component from the registry, with a choice of package manager. */
function InstallCommand({ name, className }: { name: string; className?: string }) {
  const [manager, choose] = usePackageManager();
  const reduced = useReducedMotionConfig();
  const group = React.useId();
  const command = `${managers[manager]} @eira/${name}`;
  return (
    <div className={cn("max-w-3xl overflow-hidden rounded-lg border bg-muted", className)}>
      <div className="flex items-center gap-1 border-b px-2 py-1">
        <LayoutGroup id={group}>
          <div role="radiogroup" aria-label="Package manager" className="flex">
            {(Object.keys(managers) as Manager[]).map((option) => {
              const active = option === manager;
              return (
                // biome-ignore lint/a11y/useSemanticElements: a styled radio, like a tab
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => choose(option)}
                  className={cn(
                    "relative cursor-pointer rounded-md px-2.5 py-1 font-mono text-xs outline-none transition-colors duration-(--duration-fast)",
                    "focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="install-manager"
                      layout={!reduced}
                      transition={spring.snappy}
                      className="absolute inset-0 rounded-md bg-background shadow-sm"
                    />
                  )}
                  <span className="relative">{option}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
        <CodeBlockCopyButton value={command} label="Copy command" className="ml-auto" />
      </div>
      <pre className="overflow-x-auto px-4 py-3 font-mono text-sm text-foreground">
        <code>{command}</code>
      </pre>
    </div>
  );
}

export { InstallCommand };
