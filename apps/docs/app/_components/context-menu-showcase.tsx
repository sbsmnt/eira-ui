"use client";

import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@eira/ui/components/context-menu";
import {
  ArrowDownToLine,
  ArrowUpToLine,
  ClipboardPaste,
  Copy,
  Layers,
  MousePointer2,
  Scissors,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

export function ContextMenuShowcase() {
  const [last, setLast] = useState<string | null>(null);
  const [snap, setSnap] = useState(true);
  const [rulers, setRulers] = useState(false);
  const [zoom, setZoom] = useState("fit");
  const item = (label: string) => ({ onSelect: () => setLast(label) });

  return (
    <Demo
      wide
      title="Canvas"
      description="Right-click the canvas, or long-press it on a touch screen. The menu opens at the pointer and stays inside the screen near the edges."
      className="block"
    >
      <ContextMenu>
        <ContextMenuTrigger className="grid h-56 place-items-center rounded-lg border border-dashed bg-muted/40 text-sm text-muted-foreground select-none data-[state=open]:border-ring data-[state=open]:bg-accent/40">
          <span className="flex flex-col items-center gap-2">
            <MousePointer2 className="size-5" />
            {last ? `Chose “${last}”` : "Right-click here"}
          </span>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-56">
          <ContextMenuItem {...item("Cut")}>
            <Scissors /> Cut <ContextMenuShortcut>⌘X</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem {...item("Copy")}>
            <Copy /> Copy <ContextMenuShortcut>⌘C</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem {...item("Paste")}>
            <ClipboardPaste /> Paste <ContextMenuShortcut>⌘V</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuSub>
            <ContextMenuSubTrigger>
              <Layers /> Arrange
            </ContextMenuSubTrigger>
            <ContextMenuSubContent>
              <ContextMenuItem {...item("Bring to front")}>
                <ArrowUpToLine /> Bring to front
              </ContextMenuItem>
              <ContextMenuItem {...item("Send to back")}>
                <ArrowDownToLine /> Send to back
              </ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
          <ContextMenuSeparator />
          <ContextMenuCheckboxItem
            checked={snap}
            onCheckedChange={setSnap}
            onSelect={(event) => event.preventDefault()}
          >
            Snap to grid
          </ContextMenuCheckboxItem>
          <ContextMenuCheckboxItem
            checked={rulers}
            onCheckedChange={setRulers}
            onSelect={(event) => event.preventDefault()}
          >
            Show rulers
          </ContextMenuCheckboxItem>
          <ContextMenuSeparator />
          <ContextMenuLabel inset>Zoom</ContextMenuLabel>
          <ContextMenuRadioGroup value={zoom} onValueChange={setZoom}>
            <ContextMenuRadioItem value="fit">Fit to screen</ContextMenuRadioItem>
            <ContextMenuRadioItem value="100">100%</ContextMenuRadioItem>
          </ContextMenuRadioGroup>
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive" {...item("Delete")}>
            <Trash2 /> Delete <ContextMenuShortcut>⌫</ContextMenuShortcut>
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    </Demo>
  );
}
