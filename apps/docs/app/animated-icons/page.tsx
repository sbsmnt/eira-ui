import { SiteHeader } from "~/app/_components/site-header";
import { pageMetadata } from "~/app/_lib/site";
import { breadcrumbs, StructuredData } from "~/app/_lib/structured-data";
import { iconEntries } from "./_components/icon-data";
import { IconExamples, IconProps } from "./_components/icon-examples";
import { IconExplorer } from "./_components/icon-explorer";

export const metadata = pageMetadata({
  title: "Animated icons — Eira",
  description:
    "Search Eira's animated Lucide icons, try every animation and prop, and copy the code.",
  // Not /icons: Apache keeps that address for pictures of its own.
  path: "/animated-icons",
  image: "icons",
});

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="grid scroll-mt-20 gap-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

export default function IconsPage() {
  return (
    <div className="min-h-dvh">
      <StructuredData things={[breadcrumbs({ name: "Animated icons", path: "/animated-icons" })]} />
      <SiteHeader wide />
      <main className="mx-auto grid max-w-384 gap-16 px-6 py-10">
        <div className="grid gap-8">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Animated icons</h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              {iconEntries.length} Lucide icons rebuilt with Motion, so their parts move: a bell
              that swings, a bin whose lid lifts, a check that draws itself. Search them, try each
              animation and prop, and copy the code. Install them one by one; each brings the small
              animated-icon core with it.
            </p>
            <nav
              aria-label="On this page"
              className="mt-4 flex flex-wrap items-center gap-2 text-sm"
            >
              <span className="text-muted-foreground">Jump to</span>
              {[
                { href: "#examples", label: "Examples" },
                { href: "#props", label: "Props" },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="rounded-full border bg-surface px-3 py-1 font-medium transition-colors duration-(--duration-fast) outline-none hover:border-ring/60 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>
          <IconExplorer />
        </div>

        <Section
          id="examples"
          title="Examples"
          description="How the icons behave in real interfaces: on hover, from app state, as feedback, in navigation, and drawn in."
        >
          <IconExamples />
        </Section>

        <Section
          id="props"
          title="Props"
          description="Every animated icon takes these, on top of the usual SVG props. Icons stay still when the user prefers reduced motion."
        >
          <IconProps />
        </Section>
      </main>
    </div>
  );
}
