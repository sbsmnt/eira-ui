import { Badge } from "@eira/ui/components/badge";
import Link from "next/link";
import { componentIcons } from "~/app/_components/component-icons";
import { componentPages } from "~/app/_components/component-pages";
import { Hero } from "~/app/_components/hero";
import { IconsShowcase } from "~/app/_components/icons-showcase";
import { LegacyAnchors } from "~/app/_components/legacy-anchors";
import { RichText } from "~/app/_components/rich-text";
import { pageMetadata, registryConfig } from "~/app/_lib/site";
import registry from "../../../../registry.json";

export const metadata = pageMetadata({
  title: "Eira — motion-first React components",
  description:
    "Eira is a React design system with motion built in, distributed as a shadcn-compatible registry.",
  path: "/",
});

function Code({ children }: { children: string }) {
  return (
    <pre className="mt-2 overflow-x-auto rounded-lg border bg-muted px-4 py-3 font-mono text-sm text-foreground">
      <code>{children}</code>
    </pre>
  );
}

// Counted from the registry, so the introduction stays right as components are added.
// The animated-icon core is support code for the icons, not a component of its own.
const uiItems = registry.items.filter((item) => item.type === "registry:ui");
const iconCount = uiItems.filter((item) => item.name.startsWith("icon-")).length;
const componentCount = uiItems.length - iconCount - 1;

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-32 pt-16 lg:scroll-mt-20">
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      {description && <p className="mt-2 max-w-3xl text-muted-foreground">{description}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <LegacyAnchors />
      <Hero componentCount={componentCount} iconCount={iconCount} />

      <Section id="install" title="Install">
        <ol className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-6 text-sm">
          <li>
            <p className="text-muted-foreground">
              1. In an app set up with the shadcn CLI, register the <code>@eira</code> namespace in{" "}
              <code>components.json</code>:
            </p>
            <Code>{registryConfig}</Code>
          </li>
          <li>
            <p className="text-muted-foreground">
              2. Apply the Eira theme. This replaces the app's colour palette and adds the radius
              and motion tokens:
            </p>
            <Code>pnpm dlx shadcn@latest add @eira/theme</Code>
          </li>
          <li>
            <p className="text-muted-foreground">
              3. Add components. Skip step 2 and they take on your app's own colours instead. Each
              component's page has its own install command, usage and the code for every example.
            </p>
            <Code>
              pnpm dlx shadcn@latest add @eira/button @eira/input @eira/checkbox @eira/icon-bell
            </Code>
          </li>
        </ol>
        <p className="mt-6 max-w-3xl text-sm text-muted-foreground">
          Building with a coding agent?{" "}
          <Link href="/ai" className="text-foreground underline underline-offset-2">
            Teach it Eira
          </Link>{" "}
          with one command.
        </p>
      </Section>

      <Section
        id="components"
        title="Components"
        description={`All ${componentCount} components, A–Z, with live examples, the code behind them, and how to install and use each one. Input and Field share a page.`}
      >
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {componentPages.map((page) => {
            const Icon = componentIcons[page.slug];
            if (!Icon) throw new Error(`component-icons.ts has no icon for ${page.slug}`);
            return (
              <li key={page.slug}>
                <Link
                  href={`/components/${page.slug}`}
                  className="group flex h-full gap-3 rounded-xl border bg-surface p-4 shadow-xs outline-none transition-[border-color,box-shadow] duration-(--duration-fast) hover:border-ring/50 hover:shadow-sm focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground transition-colors duration-(--duration-fast) group-hover:text-foreground">
                    <Icon className="size-4.5" />
                  </span>
                  <span className="grid content-start gap-1">
                    <span className="flex items-center gap-2">
                      <span className="font-medium">{page.title}</span>
                      {page.isNew && (
                        <Badge variant="soft" size="sm">
                          New
                        </Badge>
                      )}
                    </span>
                    <span className="line-clamp-2 text-sm text-muted-foreground">
                      <RichText>{page.description}</RichText>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section
        id="icons"
        title="Animated icons"
        description="Lucide icons rebuilt with Motion, so their parts move: a bell that swings, a bin whose lid lifts, a check that draws itself. Install them one by one; each needs the small animated-icon core, which comes with it."
      >
        <IconsShowcase />
      </Section>
    </>
  );
}
