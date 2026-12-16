"use client";

import { Kbd, KbdGroup } from "@eira/ui/components/kbd";
import { Demo } from "~/app/_components/demo";

export function KbdShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Keys and shortcuts"
        description="Single keys, keys pressed together, and three sizes that sit inside body text, menus and buttons."
        className="grid gap-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <Kbd>Esc</Kbd>
          <Kbd>↵</Kbd>
          <KbdGroup>
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
          <KbdGroup>
            <Kbd>Ctrl</Kbd>
            <span className="text-xs text-muted-foreground">+</span>
            <Kbd>Shift</Kbd>
            <span className="text-xs text-muted-foreground">+</span>
            <Kbd>P</Kbd>
          </KbdGroup>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Kbd size="sm">⇧</Kbd>
          <Kbd size="md">⇧</Kbd>
          <Kbd size="lg">⇧</Kbd>
        </div>
        <p className="text-sm text-muted-foreground">
          Press{" "}
          <KbdGroup>
            <Kbd>⌘</Kbd>
            <Kbd>B</Kbd>
          </KbdGroup>{" "}
          to collapse the side menu.
        </p>
      </Demo>
      <Demo
        title="Listening"
        description="With listen, a key presses down while you hold it on your keyboard. Try the arrow keys, or ⌘ and K together."
        className="grid justify-items-center gap-4"
      >
        <div className="grid grid-cols-3 gap-1.5">
          <span />
          <Kbd listen size="lg">
            ↑
          </Kbd>
          <span />
          <Kbd listen size="lg">
            ←
          </Kbd>
          <Kbd listen size="lg">
            ↓
          </Kbd>
          <Kbd listen size="lg">
            →
          </Kbd>
        </div>
        <KbdGroup>
          <Kbd listen size="lg">
            ⌘
          </Kbd>
          <Kbd listen size="lg">
            K
          </Kbd>
        </KbdGroup>
      </Demo>
    </div>
  );
}
