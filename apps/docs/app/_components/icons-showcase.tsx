"use client";

import { Button } from "@eira/ui/components/button";
import { ArrowRight } from "@eira/ui/components/icons/arrow-right";
import Link from "next/link";
import { iconEntries } from "~/app/animated-icons/_components/icon-data";

/** The most popular icons, to hover, and the way to the full icons page. */
export function IconsShowcase() {
  return (
    <section className="grid gap-6 rounded-xl border bg-surface p-6 shadow-xs">
      <ul aria-label="Animated icons" className="flex flex-wrap gap-2">
        {iconEntries.slice(0, 30).map(({ name, Icon }) => (
          <li key={name}>
            <Link
              href={`/animated-icons?icon=${name}`}
              aria-label={name}
              className="grid size-11 place-items-center rounded-lg border text-muted-foreground transition-colors duration-(--duration-fast) outline-none hover:border-ring/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Icon size={20} />
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Hover one to see it move. The icons page has search, every animation and prop to try, and
          more examples.
        </p>
        <Button asChild>
          <Link href="/animated-icons">
            Browse all {iconEntries.length} icons <ArrowRight />
          </Link>
        </Button>
      </div>
    </section>
  );
}
