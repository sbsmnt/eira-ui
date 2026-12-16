"use client";

import { CodeBlock } from "@eira/ui/components/code-block";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@eira/ui/components/tabs";
import { FileCode } from "lucide-react";
import { Demo } from "~/app/_components/demo";

const buttonSource = `import { Button } from "@/components/ui/button";

export function SaveButton({ saving }: { saving: boolean }) {
  return (
    <Button loading={saving} loadingLabel="Saving">
      Save changes
    </Button>
  );
}
`;

const installers = [
  ["pnpm", "pnpm dlx shadcn add @eira/code-block"],
  ["npm", "npx shadcn add @eira/code-block"],
  ["yarn", "yarn dlx shadcn add @eira/code-block"],
  ["bun", "bunx --bun shadcn add @eira/code-block"],
] as const;

const tokens = `:root {
  --radius: 0.625rem;
  --background: oklch(0.99 0.002 262);
  --foreground: oklch(0.2 0.02 262);
  --surface: oklch(1 0 0);
  --muted: oklch(0.96 0.006 262);
  --muted-foreground: oklch(0.5 0.02 262);
  --border: oklch(0.91 0.008 262);
  --primary: oklch(0.52 0.2 262);
  --primary-foreground: oklch(0.99 0.005 262);
  --chart-1: oklch(0.52 0.2 262);
  --chart-2: oklch(0.7 0.2 52);
  --duration-fast: 140ms;
  --duration-base: 220ms;
  --duration-slow: 360ms;
  --ease-smooth: cubic-bezier(0.22, 1, 0.36, 1);
}
`;

const response = `{
  "id": "run_01",
  "status": "completed",
  "usage": { "input_tokens": 1840, "output_tokens": 312 },
  "summary": "Added a dark mode toggle to the settings page and stored the choice in localStorage so it survives a reload."
}
`;

export function CodeBlockShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="A file"
        description="A title, line numbers and marked lines. Highlighting loads on first use and fades in over the plain text, so the layout never shifts. Copy swaps in a check that draws itself."
        wide
        className="block"
      >
        <CodeBlock
          code={buttonSource}
          lang="tsx"
          title="save-button.tsx"
          icon={<FileCode />}
          showLineNumbers
          highlightLines={[5, 6]}
        />
      </Demo>
      <Demo
        title="Install commands"
        description="One code block per package manager inside Tabs, each with its own copy button."
        className="block"
      >
        <Tabs defaultValue="pnpm">
          <TabsList variant="pills" size="sm">
            {installers.map(([name]) => (
              <TabsTrigger key={name} value={name}>
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
          {installers.map(([name, command]) => (
            <TabsContent key={name} value={name} className="mt-3">
              <CodeBlock code={command} lang="bash" title="Terminal" />
            </TabsContent>
          ))}
        </Tabs>
      </Demo>
      <Demo
        title="Folded and wrapped"
        description="maxLines folds long code behind a button that eases it open. wrap breaks long lines instead of scrolling."
        className="grid gap-4"
      >
        <CodeBlock code={tokens} lang="css" title="eira.css" maxLines={6} />
        <CodeBlock code={response} lang="json" title="response.json" wrap />
      </Demo>
    </div>
  );
}
