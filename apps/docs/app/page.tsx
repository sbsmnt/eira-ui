import Link from "next/link";
import { ButtonShowcase } from "~/app/_components/button-showcase";
import { DocsMobileNav, DocsSidebar } from "~/app/_components/docs-sidebar";
import { IconsShowcase } from "~/app/_components/icons-showcase";
import { InputShowcase } from "~/app/_components/input-showcase";
import { SidebarShowcase } from "~/app/_components/sidebar-showcase";
import { SiteHeader } from "~/app/_components/site-header";

function Code({ children }: { children: string }) {
  return (
    <pre className="mt-2 overflow-x-auto rounded-lg border bg-muted px-4 py-3 font-mono text-sm text-foreground">
      <code>{children}</code>
    </pre>
  );
}

function DocSection({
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
    <section id={id} className="scroll-mt-20 pt-16 first:pt-0">
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      {description && <p className="mt-2 max-w-3xl text-muted-foreground">{description}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="min-h-dvh">
      <SiteHeader wide />

      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-6 lg:grid-cols-[auto_minmax(0,1fr)] xl:gap-14">
        <DocsSidebar />

        <main className="min-w-0 py-12 lg:py-16">
          <DocsMobileNav />

          <section id="introduction" className="scroll-mt-20">
            <p className="text-sm font-medium text-primary">Design system · v0</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
              Components that feel alive.
            </h1>
            <p className="mt-4 max-w-3xl text-lg text-muted-foreground">
              Eira is a motion-first React design system. Every component shares one set of colour
              and motion tokens, respects reduced-motion settings, and installs into your app with
              the shadcn CLI.
            </p>
            <p className="mt-4 text-sm">
              <Link
                href="/themes"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Try the theme playground →
              </Link>
            </p>
          </section>

          <DocSection id="install" title="Install">
            <ol className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-6 text-sm">
              <li>
                <p className="text-muted-foreground">
                  1. In an app set up with the shadcn CLI, register the <code>@eira</code> namespace
                  in <code>components.json</code>:
                </p>
                <Code>{`"registries": {\n  "@eira": "https://<docs-url>/r/{name}.json"\n}`}</Code>
              </li>
              <li>
                <p className="text-muted-foreground">
                  2. Apply the Eira theme. This replaces the app's colour palette and adds the
                  radius and motion tokens:
                </p>
                <Code>pnpm dlx shadcn add @eira/theme</Code>
              </li>
              <li>
                <p className="text-muted-foreground">
                  3. Add components. Skip step 2 and they take on your app's own colours instead.
                </p>
                <Code>
                  pnpm dlx shadcn add @eira/button @eira/input @eira/sidebar @eira/icon-bell
                </Code>
              </li>
            </ol>
          </DocSection>

          <DocSection id="button" title="Button">
            <ButtonShowcase />
          </DocSection>

          <DocSection
            id="input"
            title="Input & Field"
            description={
              <>
                <code>@eira/input</code> installs Field with it.
              </>
            }
          >
            <InputShowcase />
          </DocSection>

          <DocSection
            id="sidebar"
            title="Sidebar"
            description="Navigation with groups, collapsible sections, badges and sub-menus. The highlight slides to the active item with a spring."
          >
            <SidebarShowcase />
          </DocSection>

          <DocSection
            id="icons"
            title="Animated icons"
            description="Lucide icons rebuilt with Motion, so their parts move: a bell that swings, a bin whose lid lifts, a check that draws itself. Install them one by one; each needs the small animated-icon core, which comes with it."
          >
            <IconsShowcase />
          </DocSection>
        </main>
      </div>
    </div>
  );
}
