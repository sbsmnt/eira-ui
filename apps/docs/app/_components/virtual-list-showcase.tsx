"use client";

import { Button } from "@eira/ui/components/button";
import { Spinner } from "@eira/ui/components/spinner";
import { VirtualList, type VirtualListHandle } from "@eira/ui/components/virtual-list";
import { useRef, useState } from "react";
import { Demo } from "~/app/_components/demo";

type Person = { id: number; name: string; team: string };

const firstNames = [
  "Alex",
  "Blake",
  "Casey",
  "Devon",
  "Eden",
  "Frankie",
  "Gray",
  "Harper",
  "Indigo",
  "Jordan",
  "Kai",
  "Logan",
  "Morgan",
  "Noor",
  "Oakley",
  "Parker",
  "Quinn",
  "Riley",
  "Sam",
  "Taylor",
  "Uma",
  "Val",
  "Wren",
  "Xen",
  "Yael",
  "Zuri",
];
const lastNames = ["Abara", "Brooks", "Costa", "Dubois", "Eriksen", "Fofana", "Garcia", "Hale"];
const teams = ["Design", "Engineering", "Finance", "People", "Support"];

// In order by first name, so the letter shown while scrolling runs from A to Z.
const people: Person[] = Array.from({ length: 10_000 }, (_, i) => ({
  id: i + 1,
  name: `${firstNames[Math.floor((i * firstNames.length) / 10_000)]} ${lastNames[i % lastNames.length]}`,
  team: teams[(i * 3) % teams.length] ?? "Support",
}));

function Directory() {
  const list = useRef<VirtualListHandle>(null);
  return (
    <div className="grid w-full max-w-md gap-3">
      <VirtualList
        label="People"
        items={people}
        getItemKey={(person) => person.id}
        estimateSize={57}
        scrollLabel={(person) => person.name[0]}
        handleRef={list}
        className="rounded-lg border bg-surface"
      >
        {(person) => (
          <div className="flex items-center gap-3 border-b px-4 py-2.5">
            <span
              aria-hidden="true"
              className="grid size-9 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground"
            >
              {person.name
                .split(" ")
                .map((word) => word[0])
                .join("")}
            </span>
            <span className="grid min-w-0 flex-1 text-sm leading-tight">
              <span className="truncate font-medium">{person.name}</span>
              <span className="text-xs text-muted-foreground">{person.team}</span>
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {person.id.toLocaleString("en")}
            </span>
          </div>
        )}
      </VirtualList>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => list.current?.scrollToIndex(0)}>
          First
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => list.current?.scrollToIndex(4999, { align: "center" })}
        >
          Number 5,000
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => list.current?.scrollToIndex(people.length - 1)}
        >
          Last
        </Button>
      </div>
    </div>
  );
}

const sentences = [
  "Deployed the new search index.",
  "Moved the nightly job an hour earlier, so it no longer overlaps with the backups.",
  "Fixed a typo.",
  "Rewrote the import step. Files with mixed line endings used to lose their last row, and now each one is checked against the count in its header before anything is saved.",
  "Archived three projects that nobody had opened this year.",
];
const note = (index: number) => ({ id: index, text: sentences[(index * 7) % 5] ?? "" });

function Activity() {
  const [notes, setNotes] = useState(() => Array.from({ length: 30 }, (_, i) => note(i)));
  const done = notes.length >= 150;

  // Stands in for a request to your server.
  const loadMore = () => {
    if (done) return;
    window.setTimeout(
      () =>
        setNotes((current) => [
          ...current,
          ...Array.from({ length: 30 }, (_, i) => note(current.length + i)),
        ]),
      900,
    );
  };

  return (
    <VirtualList
      label="Activity"
      items={notes}
      getItemKey={(item) => item.id}
      estimateSize={76}
      gap={8}
      onEndReached={loadMore}
      endThreshold={3}
      footer={
        <p className="flex h-12 items-center justify-center gap-2 text-sm text-muted-foreground">
          {done ? (
            "That's everything."
          ) : (
            <>
              <Spinner /> Loading more
            </>
          )}
        </p>
      }
      className="h-80 w-full max-w-md"
    >
      {(item) => (
        <div className="rounded-lg border bg-surface px-4 py-3 text-sm">
          <p>{item.text}</p>
          <p className="mt-1 text-xs text-muted-foreground">Note {item.id + 1}</p>
        </div>
      )}
    </VirtualList>
  );
}

export function VirtualListShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Ten thousand people"
        description="Only the rows in view are in the page. A letter beside the scrollbar shows where you are, and the buttons jump straight to a row."
      >
        <Directory />
      </Demo>
      <Demo
        title="Rows of any height, loaded as you go"
        description="Each row is measured as it appears, so they can differ. More arrive as the end comes near."
      >
        <Activity />
      </Demo>
    </div>
  );
}
