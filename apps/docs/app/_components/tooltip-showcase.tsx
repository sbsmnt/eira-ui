import { Button } from "@eira/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@eira/ui/components/tooltip";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bold,
  Code,
  Italic,
  Link2,
  Strikethrough,
  Underline,
} from "lucide-react";
import { Demo } from "~/app/_components/demo";

const tools = [
  { label: "Bold", shortcut: "⌘B", icon: Bold },
  { label: "Italic", shortcut: "⌘I", icon: Italic },
  { label: "Underline", shortcut: "⌘U", icon: Underline },
  { label: "Strikethrough", shortcut: "⌘⇧X", icon: Strikethrough },
  { label: "Inline code", shortcut: "⌘E", icon: Code },
  { label: "Add link", shortcut: "⌘K", icon: Link2 },
];

const sides = [
  { side: "top", icon: ArrowUp },
  { side: "right", icon: ArrowRight },
  { side: "bottom", icon: ArrowDown },
  { side: "left", icon: ArrowLeft },
] as const;

export function TooltipShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Toolbar"
        description="Labels for icon buttons, with their shortcuts. Once one is showing, moving along the toolbar swaps the label straight away, without the delay or the entrance."
      >
        <TooltipProvider>
          <div role="toolbar" aria-label="Formatting" className="flex gap-1 rounded-lg border p-1">
            {tools.map(({ label, shortcut, icon: Icon }) => (
              <Tooltip key={label}>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label={label} className="size-8">
                    <Icon />
                  </Button>
                </TooltipTrigger>
                <TooltipContent shortcut={shortcut}>{label}</TooltipContent>
              </Tooltip>
            ))}
          </div>
        </TooltipProvider>
      </Demo>
      <Demo
        title="Sides"
        description="It springs out from the side it's on, and flips if there isn't room. Tab to a button to show it from the keyboard."
      >
        <TooltipProvider>
          {sides.map(({ side, icon: Icon }) => (
            <Tooltip key={side}>
              <TooltipTrigger asChild>
                <Button variant="outline" size="sm">
                  <Icon /> {side[0]?.toUpperCase() + side.slice(1)}
                </Button>
              </TooltipTrigger>
              <TooltipContent side={side}>Shown on the {side}</TooltipContent>
            </Tooltip>
          ))}
        </TooltipProvider>
      </Demo>
    </div>
  );
}
