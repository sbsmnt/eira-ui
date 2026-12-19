"use client";

import { Button } from "@eira/ui/components/button";
import { CopyButton } from "@eira/ui/components/copy-button";

/** Takes a page away as Markdown, to paste into a chat with an agent. */
export function PageForAgents({ path }: { path: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <CopyButton
        // Fetched when asked for, so it doesn't weigh on the page.
        value={async () => {
          const response = await fetch(path);
          if (!response.ok) throw new Error(`${path} answered ${response.status}`);
          return response.text();
        }}
        label="Copy for AI"
        variant="outline"
        showLabel
      />
      <Button asChild variant="link" size="sm">
        <a href={path}>View as Markdown</a>
      </Button>
    </div>
  );
}
