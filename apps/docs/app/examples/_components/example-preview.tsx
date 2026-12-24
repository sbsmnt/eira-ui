"use client";

import { cn } from "@eira/ui/lib/utils";
import { useEffect, useRef, useState } from "react";

/** The width the page is drawn at before it's scaled down to fit. */
const PAGE_WIDTH = 1280;

/** The real page, small. It can't be clicked or tabbed into; the link around it opens it. */
export function ExamplePreview({ slug, className }: { slug: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setScale(element.clientWidth / PAGE_WIDTH));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={box}
      inert
      aria-hidden="true"
      className={cn(
        "relative aspect-16/10 overflow-hidden rounded-t-xl border-b bg-background",
        className,
      )}
    >
      {scale > 0 && (
        <iframe
          src={`/examples/${slug}`}
          title="Preview"
          loading="lazy"
          tabIndex={-1}
          className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
          style={{
            width: PAGE_WIDTH,
            height: (PAGE_WIDTH * 10) / 16,
            transform: `scale(${scale})`,
          }}
        />
      )}
    </div>
  );
}
