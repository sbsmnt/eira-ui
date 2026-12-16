"use client";

import { Slot } from "@radix-ui/react-slot";
import { LayoutGroup, motion } from "motion/react";
import * as React from "react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Moves between pages of a long list.
 *
 *   <Pagination>
 *     <PaginationContent>
 *       <PaginationItem><PaginationPrevious onClick={…} disabled={page === 1} /></PaginationItem>
 *       {paginationRange({ page, pageCount }).map((item) =>
 *         typeof item === "number" ? (
 *           <PaginationItem key={item}>
 *             <PaginationLink isActive={item === page} onClick={() => setPage(item)}>{item}</PaginationLink>
 *           </PaginationItem>
 *         ) : (
 *           <PaginationItem key={item}><PaginationEllipsis /></PaginationItem>
 *         ),
 *       )}
 *       <PaginationItem><PaginationNext onClick={…} /></PaginationItem>
 *     </PaginationContent>
 *   </Pagination>
 *
 * Links render as `<a>` when given an `href` and as buttons otherwise; `asChild` takes a
 * router link. The marker on the current page slides to the new page when it changes.
 */

type PageItem = number | "ellipsis-start" | "ellipsis-end";

const range = (from: number, to: number) =>
  Array.from({ length: Math.max(to - from + 1, 0) }, (_, index) => from + index);

/**
 * The pages to show: always the first and last `boundaries` pages and `siblings` pages either
 * side of the current one, with an ellipsis for each gap. The list keeps the same length as
 * the page changes, so the controls don't jump about.
 */
function paginationRange({
  page,
  pageCount,
  siblings = 1,
  boundaries = 1,
}: {
  page: number;
  pageCount: number;
  siblings?: number;
  boundaries?: number;
}): PageItem[] {
  const count = Math.max(0, Math.floor(pageCount));
  const current = Math.min(Math.max(page, 1), Math.max(count, 1));
  if (count <= boundaries * 2 + siblings * 2 + 3) return range(1, count);

  const start = range(1, Math.min(boundaries, count));
  const end = range(Math.max(count - boundaries + 1, boundaries + 1), count);
  const siblingsStart = Math.max(
    Math.min(current - siblings, count - boundaries - siblings * 2 - 1),
    boundaries + 2,
  );
  const siblingsEnd = Math.min(
    Math.max(current + siblings, boundaries + siblings * 2 + 2),
    count - boundaries - 1,
  );

  return [
    ...start,
    siblingsStart > boundaries + 2 ? "ellipsis-start" : boundaries + 1,
    ...range(siblingsStart, siblingsEnd),
    siblingsEnd < count - boundaries - 1 ? "ellipsis-end" : count - boundaries,
    ...end,
  ];
}

function Pagination({
  className,
  "aria-label": label = "Pagination",
  children,
  ...props
}: React.ComponentProps<"nav">) {
  const markerGroup = React.useId();
  return (
    <nav
      data-slot="pagination"
      aria-label={label}
      className={cn("flex justify-center", className)}
      {...props}
    >
      <LayoutGroup id={markerGroup}>{children}</LayoutGroup>
    </nav>
  );
}

function PaginationContent({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("flex flex-wrap items-center gap-1", className)}
      {...props}
    />
  );
}

function PaginationItem(props: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />;
}

const linkClassName = cn(
  "relative inline-flex h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md px-2.5 text-sm font-medium whitespace-nowrap select-none",
  "text-muted-foreground hover:bg-accent hover:text-accent-foreground aria-[current=page]:text-foreground aria-[current=page]:hover:bg-transparent",
  "[transition:transform_var(--duration-slow)_var(--ease-spring),background-color_var(--duration-fast)_var(--ease-smooth),color_var(--duration-fast)_var(--ease-smooth)]",
  "active:scale-[0.94] active:[transition-duration:var(--duration-instant)]",
  "outline-none focus-visible:ring-2 focus-visible:ring-ring",
  "disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
  "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
);

type PaginationLinkProps = Omit<React.ComponentProps<"a">, "ref"> &
  Pick<React.ComponentProps<"button">, "disabled"> & {
    /** Marks the current page. */
    isActive?: boolean;
    /** Render the child element, e.g. a router link, with these styles. */
    asChild?: boolean;
  };

function PaginationLink({
  isActive,
  asChild,
  disabled,
  href,
  className,
  children,
  ...props
}: PaginationLinkProps) {
  const shared = {
    "data-slot": "pagination-link",
    "data-active": isActive || undefined,
    "aria-current": isActive ? ("page" as const) : undefined,
    className: cn(linkClassName, className),
  };
  const marker = isActive && (
    <motion.span
      aria-hidden="true"
      layoutId="pagination-marker"
      transition={spring.snappy}
      className="absolute inset-0 rounded-md border bg-surface shadow-xs"
    />
  );

  if (asChild) {
    return (
      <Slot {...shared} aria-disabled={disabled || undefined} {...props}>
        {children}
      </Slot>
    );
  }
  const content = (
    <>
      {marker}
      <span className="relative inline-flex items-center gap-[inherit]">{children}</span>
    </>
  );
  if (href !== undefined) {
    return (
      <a
        {...shared}
        href={disabled ? undefined : href}
        aria-disabled={disabled || undefined}
        {...props}
      >
        {content}
      </a>
    );
  }
  return (
    <button
      {...shared}
      type="button"
      disabled={disabled}
      {...(props as React.ComponentProps<"button">)}
    >
      {content}
    </button>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn(
        "transition-transform duration-(--duration-base) ease-(--ease-spring)",
        direction === "left"
          ? "group-hover/step:-translate-x-0.5"
          : "group-hover/step:translate-x-0.5",
      )}
    >
      <path d={direction === "left" ? "m10 4-4 4 4 4" : "m6 4 4 4-4 4"} />
    </svg>
  );
}

function PaginationPrevious({ className, children = "Previous", ...props }: PaginationLinkProps) {
  return (
    <PaginationLink
      aria-label="Go to the previous page"
      className={cn("group/step pl-2", className)}
      {...props}
    >
      <Chevron direction="left" />
      <span className="hidden sm:inline">{children}</span>
    </PaginationLink>
  );
}

function PaginationNext({ className, children = "Next", ...props }: PaginationLinkProps) {
  return (
    <PaginationLink
      aria-label="Go to the next page"
      className={cn("group/step pr-2", className)}
      {...props}
    >
      <span className="hidden sm:inline">{children}</span>
      <Chevron direction="right" />
    </PaginationLink>
  );
}

function PaginationEllipsis({
  className,
  label = "More pages",
  ...props
}: React.ComponentProps<"span"> & { label?: string }) {
  return (
    <span
      data-slot="pagination-ellipsis"
      className={cn("flex size-9 items-center justify-center text-muted-foreground", className)}
      {...props}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="size-4">
        <circle cx="3.5" cy="8" r="1.25" />
        <circle cx="8" cy="8" r="1.25" />
        <circle cx="12.5" cy="8" r="1.25" />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export {
  type PageItem,
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  type PaginationLinkProps,
  PaginationNext,
  PaginationPrevious,
  paginationRange,
};
