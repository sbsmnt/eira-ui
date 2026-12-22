"use client";

import { cn } from "@eira/ui/lib/utils";
import Link from "next/link";
import { SiteSearch } from "~/app/_components/site-search";
import { ThemeToggle } from "~/app/_components/theme-toggle";
import { usePagePath } from "~/app/_lib/use-page-path";

const links = [
  { href: "/", label: "Components" },
  { href: "/animated-icons", label: "Icons" },
  // Phones have no room for a fourth, and find it in the menu and the search instead.
  { href: "/examples", label: "Examples", wide: true },
  { href: "/themes", label: "Theme playground", short: "Themes" },
  { href: "/ai", label: "Use with AI", widest: true },
] as const;

/**
 * The mark from app/icon.svg, drawn with the theme's colours so it follows the light/dark
 * toggle and the theme playground. The accent block slides out a little on hover.
 */
function Logo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-5 shrink-0 overflow-visible">
      <g className="fill-foreground">
        <rect x="2" y="1" width="6" height="4" />
        <rect x="2" y="6" width="9" height="4" />
        <rect x="2" y="11" width="4" height="4" />
        <rect x="7" y="11" width="7" height="4" />
      </g>
      <rect
        x="9"
        y="1"
        width="5"
        height="4"
        className="fill-primary [transition:translate_var(--duration-slow)_var(--ease-spring)] group-hover:translate-x-px group-hover:-translate-y-px"
      />
    </svg>
  );
}

export function SiteHeader({ wide = false }: { wide?: boolean }) {
  const pathname = usePagePath();

  return (
    <header className="sticky top-0 z-20 border-b bg-background/80 backdrop-blur">
      <div
        className={cn(
          "mx-auto flex h-14 items-center justify-between gap-2 px-4 sm:gap-6 sm:px-6",
          wide ? "max-w-384" : "max-w-4xl",
        )}
      >
        <div className="flex min-w-0 items-center gap-2 sm:gap-6">
          <Link href="/" className="group flex items-center gap-2 font-semibold tracking-tight">
            <Logo />
            {/* Just the mark on phones, where the header is tight; still named for screen readers. */}
            <span className="sr-only sm:not-sr-only">eira</span>
          </Link>
          <nav className="flex items-center text-sm sm:gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                className={cn(
                  "rounded-md px-2 py-1.5 whitespace-nowrap text-muted-foreground transition-colors sm:px-3 duration-(--duration-fast) hover:bg-accent hover:text-accent-foreground aria-[current=page]:text-foreground aria-[current=page]:font-medium",
                  "wide" in link && "hidden md:block",
                  // The narrowest phones have room for two.
                  "short" in link && "max-[23rem]:hidden",
                  "widest" in link && "hidden lg:block",
                )}
              >
                {"short" in link ? (
                  <>
                    <span className="md:hidden">{link.short}</span>
                    <span className="hidden md:inline">{link.label}</span>
                  </>
                ) : (
                  link.label
                )}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-1">
          <SiteSearch className="sm:mr-1 lg:w-56" />
          <a
            href="https://github.com/sbsmnt/eira-ui"
            target="_blank"
            rel="noreferrer"
            className="hidden rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors duration-(--duration-fast) hover:bg-accent hover:text-accent-foreground sm:block"
          >
            GitHub
          </a>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
