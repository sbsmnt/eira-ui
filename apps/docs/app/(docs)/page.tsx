import { Badge } from "@eira/ui/components/badge";
import Link from "next/link";
import { componentPages } from "~/app/_components/component-pages";
import { components } from "~/app/_components/docs-nav";
import { IconsShowcase } from "~/app/_components/icons-showcase";
import { LegacyAnchors } from "~/app/_components/legacy-anchors";
import { RichText } from "~/app/_components/rich-text";
import registry from "../../../../registry.json";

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

const iconFor = new Map(components.map((item) => [item.id, item.icon]));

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
      <section id="introduction" className="scroll-mt-32 lg:scroll-mt-20">
        <p className="text-sm font-medium text-primary">Design system · v0</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          Components that feel alive.
        </h1>
        <p className="mt-4 max-w-3xl text-lg text-muted-foreground">
          Eira is a motion-first React design system of {componentCount} components and {iconCount}{" "}
          animated icons. Every component shares one set of colour and motion tokens, respects
          reduced-motion settings, and installs into your app with the shadcn CLI.
        </p>
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link
            href="#components"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Browse the components ↓
          </Link>
          <Link
            href="/themes"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Try the theme playground →
          </Link>
        </p>
      </section>

      <Section id="install" title="Install">
        <ol className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-6 text-sm">
          <li>
            <p className="text-muted-foreground">
              1. In an app set up with the shadcn CLI, register the <code>@eira</code> namespace in{" "}
              <code>components.json</code>:
            </p>
            <Code>{`"registries": {\n  "@eira": "https://<docs-url>/r/{name}.json"\n}`}</Code>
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
      </Section>

      <Section
        id="components"
        title="Components"
        description={`All ${componentPages.length} pages, A–Z. Each has live examples, the code behind them, and how to install and use it.`}
      >
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {componentPages.map((page) => {
            const Icon = iconFor.get(page.slug);
            return (
              <li key={page.slug}>
                <Link
                  href={`/components/${page.slug}`}
                  className="group flex h-full gap-3 rounded-xl border bg-surface p-4 shadow-xs outline-none transition-[border-color,box-shadow] duration-(--duration-fast) hover:border-ring/50 hover:shadow-sm focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  {Icon && (
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground transition-colors duration-(--duration-fast) group-hover:text-foreground">
                      <Icon aria-hidden="true" className="size-4.5" />
                    </span>
                  )}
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
