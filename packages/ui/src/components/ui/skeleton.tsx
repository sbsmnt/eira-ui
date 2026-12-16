"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A placeholder shaped like the content that's loading. A soft highlight sweeps across it;
 * every skeleton on the page shares one clock, so they shimmer in step.
 *
 *   <Skeleton className="h-4 w-40" />
 *
 * Given children, it shows the placeholder while `loading` and then fades the children in:
 *
 *   <Skeleton loading={!user} className="h-4 w-40">{user?.name}</Skeleton>
 */

type SkeletonProps = React.ComponentProps<"div"> & {
  /** Show the placeholder (true, the default) or the children. */
  loading?: boolean;
};

const SHIMMER_MS = 1600;

function useShimmer(enabled: boolean) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const element = ref.current;
    if (!enabled || !element || typeof element.animate !== "function") return;
    const animation = element.animate(
      [{ backgroundPosition: "150% 0" }, { backgroundPosition: "-50% 0" }],
      { duration: SHIMMER_MS, iterations: Number.POSITIVE_INFINITY, easing: "ease-in-out" },
    );
    // Start every shimmer from the same moment, so skeletons sweep together.
    animation.startTime = 0;
    return () => animation.cancel();
  }, [enabled]);
  return ref;
}

function Skeleton({ className, loading = true, children, ...props }: SkeletonProps) {
  const reducedMotion = useReducedMotionConfig();
  const shimmer = useShimmer(loading && !reducedMotion);

  if (!loading) {
    return (
      <motion.div
        data-slot="skeleton-content"
        initial={{ opacity: 0, filter: "blur(4px)" }}
        animate={{ opacity: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div
      ref={shimmer}
      data-slot="skeleton"
      aria-hidden="true"
      className={cn(
        "rounded-md bg-muted",
        "bg-[linear-gradient(90deg,transparent_25%,color-mix(in_oklch,var(--foreground)_7%,transparent)_50%,transparent_75%)] bg-size-[200%_100%] bg-no-repeat",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton, type SkeletonProps };
