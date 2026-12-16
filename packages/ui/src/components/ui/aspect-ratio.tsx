import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Keeps its content at a fixed shape as the width changes, e.g. a 16:9 video or a square
 * thumbnail. Images and videos inside fill it and crop to fit.
 *
 *   <AspectRatio ratio={16 / 9}><img src="…" alt="…" /></AspectRatio>
 *
 * It uses CSS aspect-ratio, so the space is reserved before the image loads and the page
 * doesn't jump.
 */

type AspectRatioProps = React.ComponentProps<"div"> & {
  /** Width divided by height: 16 / 9, 4 / 3, 1… */
  ratio?: number;
};

function AspectRatio({ ratio = 1, className, style, ...props }: AspectRatioProps) {
  return (
    <div
      data-slot="aspect-ratio"
      style={{ aspectRatio: String(ratio), ...style }}
      className={cn(
        "relative w-full overflow-hidden [&>img]:size-full [&>img]:object-cover [&>video]:size-full [&>video]:object-cover",
        className,
      )}
      {...props}
    />
  );
}

export { AspectRatio, type AspectRatioProps };
