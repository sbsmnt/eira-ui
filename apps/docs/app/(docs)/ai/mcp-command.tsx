"use client";

import { CodeBlock } from "@eira/ui/components/code-block";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@eira/ui/components/tabs";

const clients = [
  { id: "claude", name: "Claude Code" },
  { id: "cursor", name: "Cursor" },
  { id: "vscode", name: "VS Code" },
  { id: "codex", name: "Codex" },
  { id: "opencode", name: "OpenCode" },
];

/** How to add shadcn's MCP server to each agent it knows. */
export function McpCommand() {
  return (
    <Tabs defaultValue="claude">
      <TabsList className="max-w-full overflow-x-auto">
        {clients.map(({ id, name }) => (
          <TabsTrigger key={id} value={id}>
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
      {clients.map(({ id }) => (
        <TabsContent key={id} value={id}>
          <CodeBlock code={`npx shadcn@latest mcp init --client ${id}`} lang="bash" />
        </TabsContent>
      ))}
    </Tabs>
  );
}
