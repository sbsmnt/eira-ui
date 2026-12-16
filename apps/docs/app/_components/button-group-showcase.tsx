"use client";

import { Button } from "@eira/ui/components/button";
import {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
} from "@eira/ui/components/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@eira/ui/components/dropdown-menu";
import { Input } from "@eira/ui/components/input";
import { toast } from "@eira/ui/components/toast";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Minus,
  Plus,
} from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function Stepper() {
  const [count, setCount] = useState(2);
  return (
    <ButtonGroup aria-label="Guests">
      <Button
        variant="outline"
        size="icon"
        aria-label="Fewer guests"
        disabled={count === 1}
        onClick={() => setCount((n) => n - 1)}
      >
        <Minus />
      </Button>
      <ButtonGroupText className="min-w-24 justify-center bg-surface text-foreground tabular-nums">
        {count} {count === 1 ? "guest" : "guests"}
      </ButtonGroupText>
      <Button
        variant="outline"
        size="icon"
        aria-label="More guests"
        disabled={count === 8}
        onClick={() => setCount((n) => n + 1)}
      >
        <Plus />
      </Button>
    </ButtonGroup>
  );
}

export function ButtonGroupShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Joined buttons"
        description="Neighbours share a border and only the outer corners stay round. Hover or tab through: the active button rises above the seams. Pressing one dips it instead of shrinking it."
      >
        <ButtonGroup aria-label="Text alignment">
          <Button variant="outline" size="icon" aria-label="Align left">
            <AlignLeft />
          </Button>
          <Button variant="outline" size="icon" aria-label="Align centre">
            <AlignCenter />
          </Button>
          <Button variant="outline" size="icon" aria-label="Align right">
            <AlignRight />
          </Button>
        </ButtonGroup>
        <ButtonGroup aria-label="Pages">
          <ButtonGroup>
            <Button variant="outline" size="icon" aria-label="Previous">
              <ArrowLeft />
            </Button>
            <Button variant="outline" size="icon" aria-label="Next">
              <ArrowRight />
            </Button>
          </ButtonGroup>
          <ButtonGroup>
            <Button variant="outline">Archive</Button>
            <Button variant="outline">Report</Button>
          </ButtonGroup>
        </ButtonGroup>
        <ButtonGroup orientation="vertical" aria-label="Zoom">
          <Button variant="outline" size="icon" aria-label="Zoom in">
            <Plus />
          </Button>
          <Button variant="outline" size="icon" aria-label="Zoom out">
            <Minus />
          </Button>
        </ButtonGroup>
      </Demo>
      <Demo
        title="Split button, stepper and field"
        description="A main action with a menu of alternatives, a count between two buttons, and an input joined to its button."
      >
        <ButtonGroup>
          <Button onClick={() => toast("Changes merged")}>Merge</Button>
          <ButtonGroupSeparator className="bg-primary-foreground/25" />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" aria-label="More merge options">
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => toast("Squashed and merged")}>
                Squash and merge
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => toast("Rebased and merged")}>
                Rebase and merge
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </ButtonGroup>
        <Stepper />
        <ButtonGroup className="w-full max-w-xs">
          <Input placeholder="Search issues…" aria-label="Search issues" />
          <Button variant="outline">Search</Button>
        </ButtonGroup>
      </Demo>
    </div>
  );
}
