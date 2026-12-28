"use client";

import { Skeleton } from "@eira/ui/components/skeleton";
import dynamic from "next/dynamic";

/** Only drawn in the browser, as the dates are counted from the visitor's today. */
export const WorkspaceLoader = dynamic(() => import("./workspace"), {
  ssr: false,
  loading: () => (
    <div className="mx-auto grid max-w-384 gap-6 p-6" aria-busy="true">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Project workspace</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          A small team planning six film nights by the harbour. Drag tasks across the board, follow
          them on the timeline, write the brief together and keep the files in one place. It's made
          with Eira's kanban, Gantt chart, filter bar, rich text editor and file upload.
        </p>
      </div>
      <Skeleton className="h-9 w-96 max-w-full" />
      <div className="grid gap-4 sm:grid-cols-4">
        {["a", "b", "c", "d"].map((key) => (
          <Skeleton key={key} className="h-96" />
        ))}
      </div>
    </div>
  ),
});
