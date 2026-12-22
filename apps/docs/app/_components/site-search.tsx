"use client";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@eira/ui/components/command";
import { Kbd, KbdGroup } from "@eira/ui/components/kbd";
import { cn } from "@eira/ui/lib/utils";
import { AppWindow, BookOpen, Bot, Download, Palette, Search, Shapes } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { components, hrefFor } from "~/app/_components/docs-nav";
import { usePagePath } from "~/app/_lib/use-page-path";

/**
 * Finds a component or page from anywhere on the site. The trigger looks like a search
 * field; it and ⌘K / Ctrl K open a palette, and picking a component opens its page.
 */
export function SiteSearch({
  shortcut = true,
  className,
}: {
  /** Open with ⌘K / Ctrl K. Only one search on a page should take the shortcut. */
  shortcut?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePagePath();

  const run = (action: () => void) => {
    setOpen(false);
    action();
  };

  const jump = (id: string) =>
    run(() => {
      const href = hrefFor(id);
      // A section of the home page while already there: scroll to it.
      if (pathname === "/" && href.startsWith("/#")) {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
        history.replaceState(null, "", `#${id}`);
        return;
      }
      router.push(href);
    });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search components"
        aria-keyshortcuts={shortcut ? "Meta+K Control+K" : undefined}
        className={cn(
          "group flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-input bg-surface/60 px-2.5 text-sm text-muted-foreground shadow-xs",
          "transition-[border-color,background-color,color] duration-(--duration-fast)",
          "hover:border-ring/60 hover:bg-surface hover:text-foreground",
          "outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25",
          className,
        )}
      >
        <Search className="size-4 shrink-0" />
        <span className="hidden flex-1 truncate text-left whitespace-nowrap lg:inline">
          Search components…
        </span>
        {shortcut && (
          <KbdGroup className="hidden lg:inline-flex">
            <Kbd listen>⌘</Kbd>
            <Kbd listen>K</Kbd>
          </KbdGroup>
        )}
      </button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        shortcut={shortcut ? "k" : undefined}
        title="Search"
        description="Find a component or page."
      >
        <CommandInput placeholder="Search components and pages…" />
        <CommandList>
          <CommandEmpty>Nothing found.</CommandEmpty>
          <CommandGroup heading="Components">
            {components.map((item) => (
              <CommandItem
                key={item.id}
                value={item.label}
                keywords={[item.id]}
                onSelect={() => jump(item.id)}
              >
                <item.icon /> {item.label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Pages">
            <CommandItem
              keywords={["dashboard", "landing", "chat", "workspace", "templates", "blocks"]}
              onSelect={() => run(() => router.push("/examples"))}
            >
              <AppWindow /> Examples
            </CommandItem>
            <CommandItem
              keywords={["colours", "colors", "brand", "presets", "tokens"]}
              onSelect={() => run(() => router.push("/themes"))}
            >
              <Palette /> Theme playground
            </CommandItem>
            <CommandItem
              keywords={["lucide", "icon"]}
              onSelect={() => run(() => router.push("/animated-icons"))}
            >
              <Shapes /> Animated icons
            </CommandItem>
            <CommandItem keywords={["about", "overview"]} onSelect={() => jump("introduction")}>
              <BookOpen /> Introduction
            </CommandItem>
            <CommandItem
              keywords={["shadcn", "registry", "setup"]}
              onSelect={() => jump("install")}
            >
              <Download /> Install
            </CommandItem>
            <CommandItem
              keywords={["agent", "claude", "cursor", "codex", "skill", "mcp", "llms.txt"]}
              onSelect={() => jump("ai")}
            >
              <Bot /> Use with AI
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
