"use client";

import { Avatar, AvatarFallback } from "@eira/ui/components/avatar";
import { Button } from "@eira/ui/components/button";
import { Skeleton } from "@eira/ui/components/skeleton";
import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

const people = [
  { name: "Ada Lovelace", role: "Analytical engines" },
  { name: "Grace Hopper", role: "Compilers" },
  { name: "Alan Turing", role: "Computability" },
];

function useFakeLoad(ms: number) {
  const [loading, setLoading] = useState(true);
  const timer = useRef<number | undefined>(undefined);
  const reload = useCallback(() => {
    setLoading(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setLoading(false), ms);
  }, [ms]);
  useEffect(() => {
    reload();
    return () => window.clearTimeout(timer.current);
  }, [reload]);
  return { loading, reload };
}

function PeopleDemo() {
  const { loading, reload } = useFakeLoad(1800);
  return (
    <div className="grid w-full max-w-sm gap-4">
      <ul aria-busy={loading} aria-label="Team" className="grid gap-3">
        {people.map((person) => (
          <li key={person.name} className="flex items-center gap-3">
            <Skeleton loading={loading} className="size-10 rounded-full">
              <Avatar>
                <AvatarFallback name={person.name} />
              </Avatar>
            </Skeleton>
            <div className="grid flex-1 gap-1.5">
              <Skeleton loading={loading} className="h-3.5 w-32">
                <p className="text-sm font-medium">{person.name}</p>
              </Skeleton>
              <Skeleton loading={loading} className="h-3 w-24">
                <p className="text-xs text-muted-foreground">{person.role}</p>
              </Skeleton>
            </div>
          </li>
        ))}
      </ul>
      <Button size="sm" variant="outline" className="w-fit" onClick={reload} disabled={loading}>
        <RotateCcw /> Load again
      </Button>
    </div>
  );
}

export function SkeletonShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Loading, then content"
        description="Given children, a skeleton swaps to them when loading ends, fading in from a slight blur. Mark the region aria-busy while it loads."
      >
        <PeopleDemo />
      </Demo>
      <Demo
        title="In step"
        description="Every skeleton shares one clock, so the shimmer sweeps across all of them together instead of flickering out of sync."
        className="grid w-full gap-3"
      >
        <Skeleton className="h-36 w-full rounded-lg" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </Demo>
    </div>
  );
}
