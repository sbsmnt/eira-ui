"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ThemeToggle } from "~/app/_components/theme-toggle";
import { usePagePath } from "~/app/_lib/use-page-path";
import { examples } from "./examples";

/**
 * A thin strip over each example with the way back. Its height is in `--strip`, for pages that
 * fill the rest of the screen. In the previews on the overview, which are frames, it's gone.
 */
export function ExampleFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePagePath();
  const [framed, setFramed] = useState(false);
  const title = examples.find(({ slug }) => pathname.endsWith(slug))?.title;

  useEffect(() => {
    setFramed(window.self !== window.top);
    // Follows the theme when it's changed on the page around it, or in another tab.
    const follow = (event: StorageEvent) => {
      if (event.key === "eira-theme") {
        document.documentElement.classList.toggle("dark", event.newValue === "dark");
      }
    };
    window.addEventListener("storage", follow);
    return () => window.removeEventListener("storage", follow);
  }, []);

  return (
    <div style={{ "--strip": framed ? "0px" : "2.75rem" } as React.CSSProperties}>
      {!framed && (
        <div className="flex h-11 items-center justify-between gap-4 border-b bg-muted pr-1 pl-4 text-sm">
          <Link
            href="/examples"
            className="flex items-center gap-2 rounded-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" /> Eira examples
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden text-muted-foreground sm:inline">{title}</span>
            <ThemeToggle />
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
