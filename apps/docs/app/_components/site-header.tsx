"use client";

import { cn } from "@eira/ui/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "~/app/_components/theme-toggle";

const links = [
  { href: "/", label: "Components" },
  { href: "/icons", label: "Icons" },
  { href: "/themes", label: "Theme playground" },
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
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-20 border-b bg-background/80 backdrop-blur">
      <div
        className={cn(
          "mx-auto flex h-14 items-center justify-between gap-6 px-6",
          wide ? "max-w-7xl" : "max-w-4xl",
        )}
      >
        <div className="flex min-w-0 items-center gap-3 sm:gap-6">
          <Link href="/" className="group flex items-center gap-2 font-semibold tracking-tight">
            <Logo />
            eira
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                className="rounded-md px-2.5 py-1.5 whitespace-nowrap text-muted-foreground transition-colors sm:px-3 duration-(--duration-fast) hover:bg-accent hover:text-accent-foreground aria-[current=page]:text-foreground aria-[current=page]:font-medium"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-1">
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
