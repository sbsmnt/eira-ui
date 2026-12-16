"use client";

import { Slot } from "@radix-ui/react-slot";
import { motion } from "motion/react";
import * as React from "react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The path from the top of a site to the current page.
 *
 *   <Breadcrumb>
 *     <BreadcrumbList>
 *       <BreadcrumbItem><BreadcrumbLink href="/">Home</BreadcrumbLink></BreadcrumbItem>
 *       <BreadcrumbSeparator />
 *       <BreadcrumbItem><BreadcrumbPage>Settings</BreadcrumbPage></BreadcrumbItem>
 *     </BreadcrumbList>
 *   </Breadcrumb>
 *
 * Links underline from the left on hover. Items added after the first render, as someone
 * goes deeper, slide in; items on the page from the start don't move.
 */

/** True once the list has mounted, so only items that arrive later animate in. */
const MountedContext = React.createContext(false);

function Breadcrumb({ "aria-label": label = "Breadcrumb", ...props }: React.ComponentProps<"nav">) {
  return <nav data-slot="breadcrumb" aria-label={label} {...props} />;
}

function BreadcrumbList({ className, ...props }: React.ComponentProps<"ol">) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return (
    <MountedContext.Provider value={mounted}>
      <ol
        data-slot="breadcrumb-list"
        className={cn(
          "flex flex-wrap items-center gap-1.5 text-sm break-words text-muted-foreground sm:gap-2",
          className,
        )}
        {...props}
      />
    </MountedContext.Provider>
  );
}

type MotionLiProps = Omit<
  React.ComponentProps<"li">,
  "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd"
>;

function useArrival() {
  const mounted = React.useContext(MountedContext);
  return {
    initial: mounted ? { opacity: 0, x: -6 } : false,
    animate: { opacity: 1, x: 0 },
    transition: spring.smooth,
  } as const;
}

function BreadcrumbItem({ className, ...props }: MotionLiProps) {
  return (
    <motion.li
      data-slot="breadcrumb-item"
      {...useArrival()}
      className={cn("inline-flex items-center gap-1.5", className)}
      {...props}
    />
  );
}

function BreadcrumbLink({
  asChild,
  className,
  ...props
}: React.ComponentProps<"a"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      data-slot="breadcrumb-link"
      className={cn(
        "rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        // An underline that grows from the left, drawn with a background so it can animate.
        "bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-[position:0_100%] bg-no-repeat hover:bg-[length:100%_1px]",
        "transition-[color,background-size] duration-(--duration-base) ease-(--ease-smooth)",
        className,
      )}
      {...props}
    />
  );
}

/** The current page: not a link, and announced as the current location. */
function BreadcrumbPage({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="breadcrumb-page"
      aria-current="page"
      className={cn("font-medium text-foreground", className)}
      {...props}
    />
  );
}

/** A chevron between items, or whatever you pass as children (e.g. "/"). */
function BreadcrumbSeparator({ className, children, ...props }: MotionLiProps) {
  return (
    <motion.li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      {...useArrival()}
      className={cn("[&>svg]:size-3.5", className)}
      {...props}
    >
      {children ?? (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 4 4 4-4 4" />
        </svg>
      )}
    </motion.li>
  );
}

/** Stands in for hidden items in a long path. Wrap it in a menu trigger to list them. */
function BreadcrumbEllipsis({
  className,
  label = "More pages",
  ...props
}: React.ComponentProps<"span"> & { label?: string }) {
  return (
    <span
      data-slot="breadcrumb-ellipsis"
      className={cn("flex size-6 items-center justify-center", className)}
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
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
};
