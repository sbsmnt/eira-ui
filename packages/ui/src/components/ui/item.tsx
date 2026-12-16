"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A row of media, text and actions, the building block of settings lists, file lists,
 * notifications and search results.
 *
 *   <Item variant="outline">
 *     <ItemMedia variant="icon"><Bell /></ItemMedia>
 *     <ItemContent>
 *       <ItemTitle>Notifications</ItemTitle>
 *       <ItemDescription>Choose what you hear about.</ItemDescription>
 *     </ItemContent>
 *     <ItemActions><Switch /></ItemActions>
 *   </Item>
 *
 * With `asChild` the whole row becomes a link or button: it lifts slightly under the pointer
 * and an ItemChevron nudges towards where it leads. ItemActions with `reveal` stay out of the
 * way until the row is hovered or focused, then slide in; on touch screens they always show.
 */

const InGroupContext = React.createContext(false);

function ItemGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <InGroupContext.Provider value={true}>
      {/* biome-ignore lint/a11y/useSemanticElements: rows are divs, links or buttons, which a ul can't hold */}
      <div
        role="list"
        data-slot="item-group"
        className={cn("group/item-group flex flex-col", className)}
        {...props}
      />
    </InGroupContext.Provider>
  );
}

function ItemSeparator({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      data-slot="item-separator"
      className={cn("my-0 h-px shrink-0 bg-border", className)}
      {...props}
    />
  );
}

const itemVariants = cva(
  [
    "group/item flex flex-wrap items-center rounded-lg border border-transparent text-sm outline-none",
    "transition-[background-color,border-color,box-shadow,translate] duration-(--duration-base) ease-(--ease-smooth)",
    "focus-visible:ring-2 focus-visible:ring-ring",
    // Rows that are links or buttons respond to the pointer.
    "[a]:cursor-pointer [button]:cursor-pointer [button]:w-full [button]:text-left",
    "[a]:hover:bg-accent/60 [button]:hover:bg-accent/60 [a]:active:translate-y-px [button]:active:translate-y-px",
  ],
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline:
          "border-border [a]:hover:border-ring/40 [button]:hover:border-ring/40 [a]:hover:shadow-sm [button]:hover:shadow-sm [a]:hover:-translate-y-px [button]:hover:-translate-y-px",
        muted: "bg-muted/60",
      },
      size: {
        default: "gap-4 p-4",
        sm: "gap-3 px-4 py-3",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type ItemProps = React.ComponentProps<"div"> &
  VariantProps<typeof itemVariants> & {
    /** Render the child (a link or button) as the row. */
    asChild?: boolean;
  };

function Item({ className, variant, size, asChild = false, ...props }: ItemProps) {
  const Comp = asChild ? Slot : "div";
  const inGroup = React.useContext(InGroupContext);
  return (
    <Comp
      role={inGroup && !asChild ? "listitem" : undefined}
      data-slot="item"
      data-variant={variant ?? "default"}
      data-size={size ?? "default"}
      className={cn(itemVariants({ variant, size }), className)}
      {...props}
    />
  );
}

const itemMediaVariants = cva(
  "flex shrink-0 items-center justify-center gap-2 group-has-[[data-slot=item-description]]/item:translate-y-0.5 group-has-[[data-slot=item-description]]/item:self-start [&_svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        icon: [
          "size-9 rounded-md border bg-muted text-foreground [&_svg:not([class*='size-'])]:size-4",
          "transition-[scale,rotate] duration-(--duration-slow) ease-(--ease-spring) group-hover/item:scale-105 group-hover/item:-rotate-3",
        ],
        image:
          "size-10 overflow-hidden rounded-md [&_img]:size-full [&_img]:object-cover [&_img]:transition-transform [&_img]:duration-(--duration-slow) group-hover/item:[&_img]:scale-110",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

function ItemMedia({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof itemMediaVariants>) {
  return (
    <div
      data-slot="item-media"
      data-variant={variant}
      className={cn(itemMediaVariants({ variant }), className)}
      {...props}
    />
  );
}

function ItemContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-content"
      className={cn(
        "flex min-w-0 flex-1 flex-col gap-1 [&+[data-slot=item-content]]:flex-none",
        className,
      )}
      {...props}
    />
  );
}

function ItemTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-title"
      className={cn("flex w-fit items-center gap-2 leading-snug font-medium", className)}
      {...props}
    />
  );
}

function ItemDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="item-description"
      className={cn(
        "line-clamp-2 text-sm leading-normal text-balance text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        className,
      )}
      {...props}
    />
  );
}

function ItemActions({
  className,
  reveal = false,
  ...props
}: React.ComponentProps<"div"> & {
  /** Hide until the row is hovered or has focus inside, then slide in. Always shown on touch. */
  reveal?: boolean;
}) {
  return (
    <div
      data-slot="item-actions"
      data-reveal={reveal || undefined}
      className={cn(
        "flex items-center gap-2",
        reveal && [
          "transition-[opacity,translate] duration-(--duration-base) ease-(--ease-smooth)",
          "pointer-fine:translate-x-1 pointer-fine:opacity-0",
          "pointer-fine:group-hover/item:translate-x-0 pointer-fine:group-hover/item:opacity-100",
          "pointer-fine:group-focus-within/item:translate-x-0 pointer-fine:group-focus-within/item:opacity-100",
        ],
        className,
      )}
      {...props}
    />
  );
}

function ItemHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-header"
      className={cn("flex basis-full items-center justify-between gap-2", className)}
      {...props}
    />
  );
}

function ItemFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-footer"
      className={cn("flex basis-full items-center justify-between gap-2", className)}
      {...props}
    />
  );
}

/** An arrow at the end of a linked row that nudges forward when the row is hovered. */
function ItemChevron({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      data-slot="item-chevron"
      className={cn(
        "size-4 shrink-0 text-muted-foreground [transition:translate_var(--duration-slow)_var(--ease-spring),color_var(--duration-fast)]",
        "group-hover/item:translate-x-0.5 group-hover/item:text-foreground group-focus-visible/item:translate-x-0.5",
        className,
      )}
    >
      <path d="m6 4 4 4-4 4" />
    </svg>
  );
}

export {
  Item,
  ItemActions,
  ItemChevron,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemHeader,
  ItemMedia,
  type ItemProps,
  ItemSeparator,
  ItemTitle,
  itemVariants,
};
