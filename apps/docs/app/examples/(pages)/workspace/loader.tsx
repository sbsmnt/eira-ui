"use client";

import { Skeleton } from "@eira/ui/components/skeleton";
import dynamic from "next/dynamic";

/** Only drawn in the browser, as the dates are counted from the visitor's today. */
export const WorkspaceLoader = dynamic(() => import("./workspace"), {
  ssr: false,
  loading: () => (
    <div className="mx-auto grid max-w-384 gap-6 p-6" role="status" aria-label="Loading">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-9 w-96 max-w-full" />
      <div className="grid gap-4 sm:grid-cols-4">
        {["a", "b", "c", "d"].map((key) => (
          <Skeleton key={key} className="h-96" />
        ))}
      </div>
    </div>
  ),
});
