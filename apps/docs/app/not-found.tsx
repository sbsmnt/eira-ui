import { Button } from "@eira/ui/components/button";
import type { Metadata } from "next";
import Link from "next/link";
import { MissingAddress } from "~/app/_components/missing-address";
import { SiteSearch } from "~/app/_components/site-search";
import DocsLayout from "~/app/(docs)/layout";

export const metadata: Metadata = {
  title: "Page not found — Eira",
  description: "There's nothing at this address.",
};

/** Eira's mark with one of its stones knocked out of place. */
function LooseStone() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 16" className="h-16 overflow-visible">
      <g className="fill-foreground">
        <rect x="0" y="1" width="6" height="4" />
        <rect x="0" y="6" width="9" height="4" />
        <rect x="0" y="11" width="4" height="4" />
        <rect x="5" y="11" width="7" height="4" />
      </g>
      <rect
        x="7.15"
        y="1.15"
        width="4.7"
        height="3.7"
        className="fill-none stroke-border"
        strokeWidth="0.3"
        strokeDasharray="0.8 0.6"
      />
      <rect
        x="13.5"
        y="10.6"
        width="5"
        height="4"
        transform="rotate(14 16 12.6)"
        className="fill-primary"
      />
    </svg>
  );
}

/** Shown for every address without a page. Built as 404.html for hosting that only serves files. */
export default function NotFound() {
  return (
    <DocsLayout>
      <article className="max-w-xl">
        <LooseStone />
        <h1 className="mt-8 text-4xl font-semibold tracking-tight">Page not found</h1>
        <MissingAddress />
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <Button asChild>
            <Link href="/">See all components</Link>
          </Button>
          <SiteSearch shortcut={false} />
        </div>
      </article>
    </DocsLayout>
  );
}
