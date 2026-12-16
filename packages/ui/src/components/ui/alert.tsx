"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A message that stays on the page: a notice, a warning, an error to fix.
 *
 *   <Alert variant="warning">
 *     <TriangleAlert />
 *     <AlertTitle>Your trial ends in 3 days</AlertTitle>
 *     <AlertDescription>Add a payment method to keep your projects.</AlertDescription>
 *   </Alert>
 *
 * It eases in when it appears. With `onDismiss` it gets a close button, and folds away (the
 * content below slides up to fill the gap) before calling `onDismiss`. For short-lived
 * messages about something that just happened, use a toast instead.
 */

const alertVariants = cva(
  [
    "relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border px-4 py-3 text-sm",
    "has-[>svg]:grid-cols-[1rem_1fr] has-[>svg]:gap-x-3",
    "[&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current",
  ],
  {
    variants: {
      variant: {
        neutral: "bg-surface text-surface-foreground",
        info: "border-primary/25 bg-primary/8 text-foreground [&>svg]:text-primary dark:bg-primary/12",
        // The theme has no success or warning tokens: these use fixed greens and ambers.
        success:
          "border-emerald-600/25 bg-emerald-500/8 text-foreground [&>svg]:text-emerald-600 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:[&>svg]:text-emerald-400",
        warning:
          "border-amber-500/30 bg-amber-400/10 text-foreground [&>svg]:text-amber-600 dark:border-amber-400/25 dark:bg-amber-400/10 dark:[&>svg]:text-amber-400",
        destructive:
          "border-destructive/30 bg-destructive/8 text-foreground [&>svg]:text-destructive dark:bg-destructive/15",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

type AlertProps = Omit<
  React.ComponentProps<"div">,
  "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd"
> &
  VariantProps<typeof alertVariants> & {
    /** Adds a close button. Called once the alert has folded away. */
    onDismiss?: () => void;
    /** Accessible name of the close button. */
    dismissLabel?: string;
  };

function Alert({
  className,
  variant,
  onDismiss,
  dismissLabel = "Dismiss",
  role,
  children,
  ...props
}: AlertProps) {
  const [open, setOpen] = React.useState(true);
  // Errors and warnings interrupt; other alerts are announced politely.
  const urgent = variant === "destructive" || variant === "warning";

  return (
    <AnimatePresence onExitComplete={onDismiss}>
      {open && (
        <motion.div
          key="alert"
          // Only the content eases in on mount; the height animates when it folds away.
          initial={false}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: duration.slow, ease: ease.smooth }}
          className="overflow-hidden"
        >
          <motion.div
            data-slot="alert"
            data-variant={variant ?? "neutral"}
            role={role ?? (urgent ? "alert" : "status")}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: duration.base, ease: ease.smooth }}
            className={cn(alertVariants({ variant }), onDismiss && "pr-10", className)}
            {...props}
          >
            {children}
            {onDismiss && (
              <button
                type="button"
                aria-label={dismissLabel}
                onClick={() => setOpen(false)}
                className={cn(
                  "absolute top-2.5 right-2.5 inline-flex size-6 items-center justify-center rounded-md text-muted-foreground",
                  "transition-colors duration-(--duration-fast) ease-(--ease-smooth) hover:bg-foreground/8 hover:text-foreground",
                  "outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="size-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn("col-start-2 min-h-4 leading-snug font-medium", className)}
      {...props}
    />
  );
}

function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "col-start-2 grid justify-items-start gap-1 text-muted-foreground [&_p]:leading-relaxed",
        className,
      )}
      {...props}
    />
  );
}

/** Buttons or links under the description. */
function AlertActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-actions"
      className={cn("col-start-2 mt-2 flex flex-wrap items-center gap-2", className)}
      {...props}
    />
  );
}

export { Alert, AlertActions, AlertDescription, type AlertProps, AlertTitle, alertVariants };
