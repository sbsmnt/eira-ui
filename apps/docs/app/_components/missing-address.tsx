"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { closestPages } from "~/app/_lib/closest-pages";

function readAddress() {
  try {
    return decodeURIComponent(window.location.pathname);
  } catch {
    // An address can be cut off in the middle of an encoded letter.
    return window.location.pathname;
  }
}

const never = () => () => {};

/**
 * The address that isn't there, and the pages it may have been meant for. One 404 page is built for
 * every address, so both are only known in the browser.
 */
export function MissingAddress() {
  const address = useSyncExternalStore(never, readAddress, () => null);
  const suggestions = address ? closestPages(address) : [];

  return (
    <>
      <p className="mt-3 text-lg text-muted-foreground">
        {address ? (
          <>
            There's nothing at{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-base break-all text-foreground">
              {address.length > 80 ? `${address.slice(0, 80)}…` : address}
            </code>
            . It may have moved, or the address may have a typo.
          </>
        ) : (
          "There's nothing at this address. It may have moved, or the address may have a typo."
        )}
      </p>
      {suggestions.length > 0 && (
        <section aria-labelledby="did-you-mean" className="mt-8">
          <h2 id="did-you-mean" className="text-sm font-medium text-muted-foreground">
            Did you mean
          </h2>
          <ul className="mt-3 grid gap-2">
            {suggestions.map(({ path, label }) => (
              <li key={path}>
                <Link
                  href={path}
                  className="group flex items-center justify-between gap-4 rounded-lg border bg-surface px-4 py-3 transition-colors duration-(--duration-fast) outline-none hover:border-ring/60 hover:bg-accent focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{label}</span>
                    <span className="block truncate font-mono text-xs text-muted-foreground">
                      {path}
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--duration-fast) motion-safe:group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
