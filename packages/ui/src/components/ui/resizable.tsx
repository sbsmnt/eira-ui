"use client";

import type * as React from "react";
import * as ResizablePrimitive from "react-resizable-panels";
import { cn } from "@/lib/utils";

/**
 * Panels with handles between them that you drag to resize, like an editor's side bar.
 * Built on react-resizable-panels.
 *
 *   <ResizablePanelGroup orientation="horizontal">
 *     <ResizablePanel defaultSize="25" minSize="15">Files</ResizablePanel>
 *     <ResizableHandle withHandle />
 *     <ResizablePanel>Editor</ResizablePanel>
 *   </ResizablePanelGroup>
 *
 * Sizes without a unit are percentages ("25" is 25%); numbers are pixels. The handle's line
 * thickens and takes the ring colour under the pointer or while dragging, and its grip
 * grows. Arrow keys resize from a focused handle, and a double-click resets the sizes.
 */

function ResizablePanelGroup({
  className,
  orientation = "horizontal",
  ...props
}: React.ComponentProps<typeof ResizablePrimitive.Group>) {
  return (
    <ResizablePrimitive.Group
      data-slot="resizable-panel-group"
      data-orientation={orientation}
      orientation={orientation}
      className={cn("flex size-full data-[orientation=vertical]:flex-col", className)}
      {...props}
    />
  );
}

function ResizablePanel(props: React.ComponentProps<typeof ResizablePrimitive.Panel>) {
  return <ResizablePrimitive.Panel data-slot="resizable-panel" {...props} />;
}

type ResizableHandleProps = React.ComponentProps<typeof ResizablePrimitive.Separator> & {
  /** Show a small grip in the middle of the line. */
  withHandle?: boolean;
};

function ResizableHandle({ withHandle, className, ...props }: ResizableHandleProps) {
  return (
    <ResizablePrimitive.Separator
      data-slot="resizable-handle"
      className={cn(
        "group/handle relative flex shrink-0 items-center justify-center bg-border outline-none",
        // A wider hit area than the 1px line you see.
        "after:absolute after:inset-y-0 after:left-1/2 after:w-3 after:-translate-x-1/2",
        "aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full aria-[orientation=vertical]:w-px",
        "aria-[orientation=horizontal]:after:inset-x-0 aria-[orientation=horizontal]:after:inset-y-auto aria-[orientation=horizontal]:after:top-1/2 aria-[orientation=horizontal]:after:left-0 aria-[orientation=horizontal]:after:h-3 aria-[orientation=horizontal]:after:w-full aria-[orientation=horizontal]:after:translate-x-0 aria-[orientation=horizontal]:after:-translate-y-1/2",
        // The line itself: thickens and colours on hover, focus and drag.
        "before:absolute before:inset-0 before:bg-ring before:opacity-0 before:transition-[opacity,scale] before:duration-(--duration-base) before:ease-(--ease-smooth)",
        "aria-[orientation=vertical]:before:scale-x-100 aria-[orientation=horizontal]:before:scale-y-100",
        "hover:before:opacity-100 hover:aria-[orientation=vertical]:before:scale-x-300 hover:aria-[orientation=horizontal]:before:scale-y-300",
        "data-[separator=active]:before:opacity-100 data-[separator=active]:aria-[orientation=vertical]:before:scale-x-300 data-[separator=active]:aria-[orientation=horizontal]:before:scale-y-300",
        "focus-visible:before:opacity-100 focus-visible:aria-[orientation=vertical]:before:scale-x-300 focus-visible:aria-[orientation=horizontal]:before:scale-y-300",
        "data-[separator=disabled]:pointer-events-none",
        className,
      )}
      {...props}
    >
      {withHandle && (
        <span
          aria-hidden="true"
          className={cn(
            "z-10 flex shrink-0 items-center justify-center gap-0.5 rounded-full border bg-surface text-muted-foreground shadow-xs",
            "h-6 w-3.5 flex-col group-aria-[orientation=horizontal]/handle:h-3.5 group-aria-[orientation=horizontal]/handle:w-6 group-aria-[orientation=horizontal]/handle:flex-row",
            "[transition:scale_var(--duration-slow)_var(--ease-spring),color_var(--duration-fast),border-color_var(--duration-fast)]",
            "group-hover/handle:scale-110 group-hover/handle:border-ring group-hover/handle:text-foreground",
            "group-data-[separator=active]/handle:scale-110 group-data-[separator=active]/handle:border-ring group-data-[separator=active]/handle:text-foreground",
          )}
        >
          {[0, 1, 2].map((dot) => (
            <span key={dot} className="size-0.75 rounded-full bg-current" />
          ))}
        </span>
      )}
    </ResizablePrimitive.Separator>
  );
}

export { ResizableHandle, type ResizableHandleProps, ResizablePanel, ResizablePanelGroup };
