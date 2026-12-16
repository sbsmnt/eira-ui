"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { motion, useReducedMotion } from "motion/react";
import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Shows that something is loading.
 *
 *   <Spinner />
 *   <Spinner variant="dots" size="lg" label="Saving" />
 *
 * The ring's arc breathes as it turns; the dots bounce one after another. Screen readers hear
 * the label once. With reduced motion, the ring turns slowly and the dots fade instead.
 */

const spinnerVariants = cva("inline-flex shrink-0 items-center justify-center text-current", {
  variants: {
    size: {
      sm: "size-4",
      md: "size-6",
      lg: "size-8",
    },
  },
  defaultVariants: { size: "md" },
});

type SpinnerProps = Omit<
  React.ComponentProps<"span">,
  "children" | "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd"
> &
  VariantProps<typeof spinnerVariants> & {
    variant?: "ring" | "dots";
    /** Read out by screen readers. */
    label?: string;
  };

function Ring({ reduced }: { reduced: boolean }) {
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className="size-full"
      animate={{ rotate: 360 }}
      transition={{
        duration: reduced ? 2.4 : 0.9,
        ease: "linear",
        repeat: Number.POSITIVE_INFINITY,
      }}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
      <motion.circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={{ pathLength: 0.25 }}
        animate={reduced ? undefined : { pathLength: [0.15, 0.6, 0.15] }}
        transition={{ duration: 1.6, ease: "easeInOut", repeat: Number.POSITIVE_INFINITY }}
      />
    </motion.svg>
  );
}

function Dots({ reduced }: { reduced: boolean }) {
  return (
    <span aria-hidden="true" className="flex size-full items-center justify-center gap-[12%]">
      {[0, 1, 2].map((index) => (
        <motion.span
          key={index}
          className="aspect-square w-1/4 rounded-full bg-current"
          animate={reduced ? { opacity: [0.3, 1, 0.3] } : { y: ["0%", "-60%", "0%"] }}
          transition={{
            duration: reduced ? 1.4 : 0.7,
            ease: "easeInOut",
            repeat: Number.POSITIVE_INFINITY,
            delay: index * (reduced ? 0.25 : 0.12),
          }}
        />
      ))}
    </span>
  );
}

function Spinner({ variant = "ring", size, label = "Loading", className, ...props }: SpinnerProps) {
  const reduced = useReducedMotion() ?? false;
  return (
    <span
      role="status"
      data-slot="spinner"
      data-variant={variant}
      className={cn(spinnerVariants({ size }), className)}
      {...props}
    >
      {variant === "dots" ? <Dots reduced={reduced} /> : <Ring reduced={reduced} />}
      <span className="sr-only">{label}</span>
    </span>
  );
}

export { Spinner, type SpinnerProps, spinnerVariants };
