"use client";

import { Button } from "@eira/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@eira/ui/components/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@eira/ui/components/input-group";
import { FolderOpen, Plus, RotateCcw, Search, SearchX } from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

export function EmptyShowcase() {
  // Remounting replays the entrance.
  const [run, setRun] = useState(0);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="First run"
        description="The icon pops in and the text and actions rise in one after another. With float, the icon drifts gently."
        className="block"
      >
        <Empty key={run} className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon" float>
              <FolderOpen />
            </EmptyMedia>
            <EmptyTitle>No projects yet</EmptyTitle>
            <EmptyDescription>
              Projects keep your components, themes and tokens together. Create one to get started.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex gap-2">
              <Button>
                <Plus /> New project
              </Button>
              <Button variant="outline">Import</Button>
            </div>
          </EmptyContent>
        </Empty>
        <Button variant="ghost" size="sm" className="mt-3" onClick={() => setRun((n) => n + 1)}>
          <RotateCcw /> Replay
        </Button>
      </Demo>
      <Demo
        title="No results"
        description="Without a border, for empty search results inside a page. The content slot can hold another search."
        className="block"
      >
        <Empty key={run}>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchX />
            </EmptyMedia>
            <EmptyTitle>Nothing matches “tooltp”</EmptyTitle>
            <EmptyDescription>
              Check the spelling, or <a href="#tooltip">browse all components</a>.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <InputGroup>
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              <InputGroupInput defaultValue="tooltip" aria-label="Search again" />
            </InputGroup>
          </EmptyContent>
        </Empty>
      </Demo>
    </div>
  );
}
