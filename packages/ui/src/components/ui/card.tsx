import { Slot } from "@radix-ui/react-slot";
import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A surface that groups related content.
 *
 *   <Card>
 *     <CardHeader>
 *       <CardTitle>Pro</CardTitle>
 *       <CardDescription>For growing teams</CardDescription>
 *       <CardAction><Badge>Popular</Badge></CardAction>
 *     </CardHeader>
 *     <CardContent>…</CardContent>
 *     <CardFooter><Button>Upgrade</Button></CardFooter>
 *   </Card>
 *
 * With `interactive`, the card lifts on hover and settles with a spring when pressed. Use it
 * when the whole card is one link or button: pass `asChild` and wrap an `<a>` or `<button>`.
 */

type CardProps = React.ComponentProps<"div"> & {
  /** Lift on hover and squash on press. For cards that are a single link or button. */
  interactive?: boolean;
  /** Render the child element (e.g. a link) with card styles instead of a `<div>`. */
  asChild?: boolean;
};

function Card({ className, interactive = false, asChild = false, ...props }: CardProps) {
  const Component = asChild ? Slot : "div";
  return (
    <Component
      data-slot="card"
      data-interactive={interactive || undefined}
      className={cn(
        "group/card flex flex-col gap-5 rounded-xl border bg-surface py-5 text-surface-foreground shadow-xs",
        interactive && [
          "cursor-pointer text-left outline-none",
          "[transition:translate_var(--duration-slow)_var(--ease-spring),scale_var(--duration-slow)_var(--ease-spring),box-shadow_var(--duration-base)_var(--ease-smooth),border-color_var(--duration-fast)_var(--ease-smooth)]",
          "hover:-translate-y-1 hover:border-ring/40 hover:shadow-lg",
          "active:translate-y-0 active:scale-[0.985] active:shadow-sm active:[transition-duration:var(--duration-instant)]",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        ],
        className,
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "grid auto-rows-min grid-rows-[auto_auto] items-start gap-1 px-5",
        "has-data-[slot=card-action]:grid-cols-[1fr_auto]",
        className,
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return (
    <h3 data-slot="card-title" className={cn("leading-snug font-semibold", className)} {...props} />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="card-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

/** Sits in the header's top-right corner, e.g. a badge or a menu button. */
function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn("col-start-2 row-span-2 row-start-1 self-start justify-self-end", className)}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("px-5", className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn("flex items-center gap-2 px-5", className)}
      {...props}
    />
  );
}

export {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  type CardProps,
  CardTitle,
};
