import { componentGuidance } from "~/app/_components/component-guidance";
import { componentPages, findComponentPage } from "~/app/_components/component-pages";
import { componentParts } from "~/app/_components/component-parts";
import { examples } from "~/app/examples/_components/examples";
import { getDemoCode, getParts, getUsage } from "./demo-source";
import { getBuiltOn, getLibraries } from "./dependencies";
import { questions } from "./questions";
import { absolute, registryConfig } from "./site";

/** The docs as plain text, for agents: the same sources as the pages, without the page. */

const code = (text: string, lang: string) => `\`\`\`${lang}\n${text.trim()}\n\`\`\``;

/** Components documented on another's page. */
const alsoHere: Record<string, string[]> = { input: ["field"] };

export const markdownPath = (slug: string) => `/components/${slug}.md`;

export const setupSteps = [
  `Eira installs with the shadcn CLI into a React app with Tailwind CSS v4. Register it in
\`components.json\` first:`,
  code(registryConfig, "json"),
].join("\n\n");

/** One component's page. */
export function componentMarkdown(slug: string): string | null {
  const page = findComponentPage(slug);
  if (!page) return null;
  const guidance = componentGuidance[slug];
  const usage = getUsage(slug);
  const groups = componentParts[slug];
  const libraries = getLibraries(slug);
  const builtOn = getBuiltOn(slug);

  const sections = [
    `# ${page.title}`,
    page.description,
    ...(guidance
      ? [
          "## When to use it",
          [
            ...guidance.use.map((reason) => `- Use it ${reason}.`),
            ...guidance.instead.map(
              ([need, other]) =>
                `- To ${need}, use [${findComponentPage(other)?.title}](${absolute(markdownPath(other))}) instead.`,
            ),
          ].join("\n"),
        ]
      : []),
    "## Install",
    code(`npx shadcn@latest add @eira/${slug}`, "bash"),
    `This needs the \`@eira\` registry in \`components.json\`. See ${absolute("/llms.txt")}.`,
  ];
  if (usage) sections.push("## Usage", code(usage, "tsx"));

  sections.push("## Parts");
  if (groups) {
    for (const group of groups) {
      sections.push(`### ${group.title}`);
      if (group.description) sections.push(group.description);
      for (const part of group.parts) {
        const props = (part.props ?? []).map(
          (prop) =>
            `- \`${prop.name}\` (\`${prop.type}\`${prop.required ? ", required" : ""}${
              prop.default ? `, default \`${prop.default}\`` : ""
            }): ${prop.description}`,
        );
        sections.push([`**\`${part.name}\`**: ${part.description}`, ...props].join("\n"));
      }
    }
  } else {
    sections.push(
      getParts(slug)
        .map((name) => `\`${name}\``)
        .join(", "),
    );
  }
  for (const name of alsoHere[slug] ?? []) {
    const parts = getParts(name).map((part) => `\`${part}\``);
    sections.push(`From \`@/components/ui/${name}\`, installed with it: ${parts.join(", ")}`);
  }
  sections.push(
    `Every prop is documented in the component's source, which the CLI copies into your project. To read it without installing: ${absolute(`/r/${slug}.json`)}`,
  );

  const demos = getDemoCode(page.showcase);
  if (demos.length > 0) {
    sections.push("## Examples");
    for (const demo of demos) sections.push(`### ${demo.title}`, code(demo.code, "tsx"));
  }

  sections.push("## Dependencies");
  if (page.dependencyNote) sections.push(page.dependencyNote);
  sections.push(
    [
      `- Libraries: ${libraries.map(({ name }) => `\`${name}\``).join(", ") || "none"}`,
      `- Eira components: ${builtOn.map(({ name }) => `\`${name}\``).join(", ") || "none"}`,
      "",
      "The CLI installs them too.",
    ].join("\n"),
  );
  return `${sections.join("\n\n")}\n`;
}

/** /llms.txt: what Eira is, how to install it, and a link to everything else. */
export function llmsIndex() {
  return `# Eira

> A motion-first React design system of ${componentPages.length + Object.values(alsoHere).flat().length} components, installed as source with the shadcn CLI. Built on Radix primitives, Tailwind CSS v4 and Motion.

${setupSteps}

Then add what you need, such as \`npx shadcn@latest add @eira/button @eira/dialog\`. The parts are imported from \`@/components/ui/<name>\`.

Agents should install the skill before building anything. It says which component to choose, gives the rules for colour, motion and forms, and has recipes for common screens:

${code("npx shadcn@latest add @eira/skill", "bash")}

Good to know:

- It looks like shadcn/ui, but the names differ in places. A \`Button\`'s main variant is \`primary\`, not \`default\`, and toasts come from \`toast\`, not \`sonner\`.
- Use the theme's colours (\`bg-surface\`, \`text-muted-foreground\`), never fixed ones. They work in light and dark mode.
- Components animate themselves and respect reduced motion. Don't add animation around them.

## Components

${componentPages
  .map(
    ({ slug, title, description }) =>
      `- [${title}](${absolute(markdownPath(slug))}): ${description}`,
  )
  .join("\n")}

## Example pages

${examples
  .map(
    ({ slug, title, description }) =>
      `- [${title}](${absolute(`/examples/${slug}`)}): ${description}`,
  )
  .join("\n")}

## Common questions

${questions.map(({ question, answer }) => `### ${question}\n\n${answer}`).join("\n\n")}

## Optional

- [Animated icons](${absolute("/animated-icons")}): Lucide icons whose parts move. Install one with \`@eira/icon-<lucide-name>\`.
- [Theme playground](${absolute("/themes")}): change the colours, corners and motion, and export the CSS.
- [Use with AI](${absolute("/ai")}): set up an agent to build with Eira.
- [Common questions](${absolute("/faq")}): the answers above, as a page.
`;
}
