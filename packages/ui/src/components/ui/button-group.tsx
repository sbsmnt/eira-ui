import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Joins related buttons into one control, like a split button or a toolbar segment.
 *
 *   <ButtonGroup aria-label="Text alignment">
 *     <Button variant="outline">Left</Button>
 *     <Button variant="outline">Centre</Button>
 *     <Button variant="outline">Right</Button>
 *   </ButtonGroup>
 *
 * Neighbours share their borders and only the outer corners stay round. The button under the
 * pointer or keyboard rises above its neighbours, so its border and focus ring aren't hidden.
 * Inside a group, a pressed button dips instead of shrinking, so the joins stay closed.
 * Groups can hold inputs, selects and ButtonGroupText too, and nest for gaps between sets.
 */

const buttonGroupVariants = cva(
  [
    "flex w-fit items-stretch",
    "*:focus-visible:relative *:focus-visible:z-10 *:hover:relative *:hover:z-[5]",
    // Squashing a joined button would open gaps at the seams; dip it instead.
    "[&>[data-slot=button]]:active:scale-100 [&>[data-slot=button]]:active:translate-y-px",
    // Nested groups sit apart, each joined inside.
    "has-[>[data-slot=button-group]]:gap-2",
  ],
  {
    variants: {
      orientation: {
        horizontal: [
          "[&>*:not(:first-child)]:rounded-l-none [&>*:not(:last-child)]:rounded-r-none",
          "[&>*:not(:first-child)]:-ml-px [&>[data-slot=button-group]]:ml-0",
          "[&>[data-slot=input-wrapper]:not(:first-child)>input]:rounded-l-none [&>[data-slot=input-wrapper]:not(:last-child)>input]:rounded-r-none",
        ],
        vertical: [
          "flex-col",
          "[&>*:not(:first-child)]:rounded-t-none [&>*:not(:last-child)]:rounded-b-none",
          "[&>*:not(:first-child)]:-mt-px [&>[data-slot=button-group]]:mt-0",
        ],
      },
    },
    defaultVariants: { orientation: "horizontal" },
  },
);

type ButtonGroupProps = React.ComponentProps<"div"> & VariantProps<typeof buttonGroupVariants>;

function ButtonGroup({ className, orientation = "horizontal", ...props }: ButtonGroupProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a border and legend
    <div
      role="group"
      data-slot="button-group"
      data-orientation={orientation}
      className={cn(buttonGroupVariants({ orientation }), className)}
      {...props}
    />
  );
}

/** A label or unit inside a group, styled to sit flush with the buttons around it. */
function ButtonGroupText({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"div"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="button-group-text"
      className={cn(
        "flex items-center gap-2 rounded-md border border-input bg-muted px-3 text-sm font-medium text-muted-foreground shadow-xs [&_svg]:size-4",
        className,
      )}
      {...props}
    />
  );
}

/** A thin line between buttons that have no border of their own, like secondary ones. */
function ButtonGroupSeparator({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<"div"> & { orientation?: "horizontal" | "vertical" }) {
  return (
    <div
      aria-hidden="true"
      data-slot="button-group-separator"
      data-orientation={orientation}
      className={cn(
        "relative z-10 shrink-0 self-stretch bg-foreground/15",
        orientation === "vertical" ? "my-1.5 w-px" : "mx-1.5 h-px",
        // The group's join rules mustn't move or round the separator itself.
        "m-0! rounded-none!",
        orientation === "vertical" ? "my-1.5!" : "mx-1.5!",
        className,
      )}
      {...props}
    />
  );
}

export {
  ButtonGroup,
  type ButtonGroupProps,
  ButtonGroupSeparator,
  ButtonGroupText,
  buttonGroupVariants,
};
