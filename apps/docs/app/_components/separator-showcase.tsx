"use client";

import { Button } from "@eira/ui/components/button";
import { Separator } from "@eira/ui/components/separator";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function RevealDemo() {
  const [key, setKey] = useState(0);
  return (
    <div className="grid w-full gap-4">
      <div key={key} className="grid gap-4">
        <Separator reveal />
        <Separator reveal>Continue with</Separator>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="justify-self-start"
        onClick={() => setKey(key + 1)}
      >
        Replay
      </Button>
    </div>
  );
}

export function SeparatorShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Horizontal and vertical"
        description="Divides sections of a card or a row of links. Decorative by default, so screen readers skip it; set decorative={false} when it separates real sections."
        className="block"
      >
        <div className="grid gap-1">
          <p className="font-medium">Eira</p>
          <p className="text-sm text-muted-foreground">Motion-first React components.</p>
        </div>
        <Separator className="my-4" />
        <div className="flex h-5 items-center gap-4 text-sm">
          <span>Docs</span>
          <Separator orientation="vertical" />
          <span>Themes</span>
          <Separator orientation="vertical" />
          <span>Icons</span>
        </div>
      </Demo>
      <Demo
        title="Label and reveal"
        description="Text in the middle splits the line in two. With reveal, the lines draw out the first time they scroll into view; a labelled one grows away from its label."
      >
        <RevealDemo />
      </Demo>
    </div>
  );
}
