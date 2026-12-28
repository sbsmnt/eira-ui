import { CodeBlock } from "@eira/ui/components/code-block";
import Link from "next/link";
import { InstallCommand } from "~/app/_components/install-command";
import { pageMetadata, registryConfig, siteUrl } from "~/app/_lib/site";
import { breadcrumbs, StructuredData } from "~/app/_lib/structured-data";
import { McpCommand } from "./mcp-command";

export const metadata = pageMetadata({
  title: "Use Eira with AI coding agents — Eira",
  description:
    "Set up Claude Code, Cursor, Codex and other agents to build with Eira: a skill, the shadcn MCP server and docs in plain text.",
  path: "/ai",
  image: "ai",
});

const prompt = `Build this with Eira, a React design system installed with the shadcn CLI.

1. Read ${siteUrl ?? "https://<docs-url>"}/llms.txt. It explains the setup and lists every component.
2. Make sure components.json has the @eira registry, then run: npx shadcn@latest add @eira/skill
3. Read .claude/skills/eira/SKILL.md and follow it.
4. Install the components you need. Don't write them by hand.

What I want: `;

function Step({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div>
        <h2 id={id} className="scroll-mt-32 text-xl font-semibold tracking-tight lg:scroll-mt-20">
          {title}
        </h2>
        <p className="mt-1 text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

export default function AiPage() {
  return (
    <article className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-12">
      <StructuredData things={[breadcrumbs({ name: "Use with AI", path: "/ai" })]} />
      <header>
        <h1 className="text-4xl font-semibold tracking-tight">Use with AI</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Coding agents know shadcn/ui, but not what Eira adds or does differently. Give them the
          skill, and they choose the right component and use its real names.
        </p>
      </header>

      <Step
        id="prompt"
        title="The quick way"
        description="Paste this into any agent that can run commands, and finish the last line."
      >
        <CodeBlock code={prompt} title="Prompt" wrap />
      </Step>

      <Step
        id="skill"
        title="Install the skill"
        description={
          <>
            It says which component to use when, gives the rules for colour, motion and forms, and
            has recipes for common screens. Register <code>@eira</code> in{" "}
            <code>components.json</code>, then add it:
          </>
        }
      >
        <CodeBlock code={registryConfig} lang="json" title="components.json" />
        <InstallCommand name="skill" />
        <p className="text-sm text-muted-foreground">
          It lands in <code>.claude/skills/eira</code>, where Claude Code finds it. For another
          agent, copy the folder to where that one keeps its skills, or mention{" "}
          <code>.claude/skills/eira/SKILL.md</code> in its instructions, such as{" "}
          <code>AGENTS.md</code>.
        </p>
      </Step>

      <Step
        id="mcp"
        title="Let it search the registry"
        description={
          <>
            shadcn's MCP server lets an agent search, read and install from every registry in{" "}
            <code>components.json</code>, so it works with Eira as it is.
          </>
        }
      >
        <McpCommand />
        <p className="text-sm text-muted-foreground">
          Then ask for something like “add Eira's data table to the orders page”.
        </p>
      </Step>

      <Step
        id="text"
        title="Docs in plain text"
        description="The same docs without the page around them, so they take up less of an agent's memory."
      >
        <ul className="divide-y overflow-hidden rounded-lg border text-sm">
          {[
            { href: "/llms.txt", text: "Setup, the main rules, and a link to every component" },
            { href: "/components/button.md", text: "Any component's page: add .md to its address" },
            { href: "/r/button.json", text: "A component's source, with every prop explained" },
          ].map(({ href, text }) => (
            <li key={href} className="grid gap-x-4 gap-y-0.5 px-4 py-2.5 sm:grid-cols-[15rem_1fr]">
              <a
                href={href}
                className="font-mono text-[0.8125rem] underline-offset-2 hover:underline"
              >
                {href}
              </a>
              <span className="text-muted-foreground">{text}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">
          Every{" "}
          <Link href="/#components" className="underline underline-offset-2 hover:text-foreground">
            component's page
          </Link>{" "}
          also has a <strong className="font-medium text-foreground">Copy for AI</strong> button.
        </p>
      </Step>
    </article>
  );
}
