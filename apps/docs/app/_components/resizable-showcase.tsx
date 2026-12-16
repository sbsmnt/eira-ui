"use client";

import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@eira/ui/components/resizable";
import { FileCode, Folder } from "lucide-react";
import { Demo } from "~/app/_components/demo";

const files = ["button.tsx", "calendar.tsx", "carousel.tsx", "resizable.tsx", "table.tsx"];

function Pane({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex size-full min-w-0 flex-col gap-2 overflow-hidden p-4">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</p>
      {children}
    </div>
  );
}

export function ResizableShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <Demo
        title="Editor layout"
        description="Drag a handle to resize the panels beside it; the line thickens and the grip grows under the pointer. Focus a handle and use the arrow keys, or double-click it to reset. The file list collapses when dragged below its minimum."
        className="block"
      >
        <div className="h-80 overflow-hidden rounded-lg border">
          <ResizablePanelGroup orientation="horizontal">
            <ResizablePanel defaultSize="28" minSize="18" collapsible collapsedSize="0">
              <Pane title="Files">
                <p className="flex items-center gap-2 text-sm">
                  <Folder className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate">components</span>
                </p>
                {files.map((file) => (
                  <p key={file} className="flex items-center gap-2 pl-4 font-mono text-sm">
                    <FileCode className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate">{file}</span>
                  </p>
                ))}
              </Pane>
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel minSize="30">
              <ResizablePanelGroup orientation="vertical">
                <ResizablePanel defaultSize="65" minSize="25">
                  <Pane title="carousel.tsx">
                    <pre className="font-mono text-xs leading-relaxed text-muted-foreground">
                      {`function Carousel({ loop, autoplay }) {\n  const track = useRef(null);\n  // Native scroll snap does the hard part.\n  …\n}`}
                    </pre>
                  </Pane>
                </ResizablePanel>
                <ResizableHandle withHandle />
                <ResizablePanel minSize="15">
                  <Pane title="Terminal">
                    <p className="font-mono text-xs text-muted-foreground">$ pnpm test</p>
                    <p className="font-mono text-xs text-emerald-500">✓ All tests passed</p>
                  </Pane>
                </ResizablePanel>
              </ResizablePanelGroup>
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </Demo>
    </div>
  );
}
