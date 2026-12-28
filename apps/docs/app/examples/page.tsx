import { Badge } from "@eira/ui/components/badge";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { componentPages } from "~/app/_components/component-pages";
import { SiteHeader } from "~/app/_components/site-header";
import { pageMetadata } from "~/app/_lib/site";
import { breadcrumbs, StructuredData } from "~/app/_lib/structured-data";
import { ExamplePreview } from "./_components/example-preview";
import { examples } from "./_components/examples";

export const metadata = pageMetadata({
  title: "Examples — Eira",
  description:
    "Full pages built from Eira's components: a dashboard, a landing page, an AI chat, a project workspace and a drum machine.",
  path: "/examples",
  image: "examples",
});

const titleOf = (slug: string) => componentPages.find((page) => page.slug === slug)?.title ?? slug;

export default function ExamplesPage() {
  return (
    <div className="min-h-dvh">
      <StructuredData things={[breadcrumbs({ name: "Examples", path: "/examples" })]} />
      <SiteHeader wide />
      <main className="mx-auto grid max-w-384 gap-10 px-6 py-10">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Examples</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Full pages that show the components working together. The companies, people and numbers
            are made up.
          </p>
        </div>
        <ul className="grid gap-8 lg:grid-cols-2">
          {examples.map(({ slug, title, description, components }) => (
            <li
              key={slug}
              // One left over at the end takes the whole row, with its words beside it.
              className="group relative rounded-xl border bg-surface text-surface-foreground transition-shadow duration-(--duration-base) focus-within:ring-2 focus-within:ring-ring hover:shadow-lg lg:last:odd:col-span-2 lg:last:odd:grid lg:last:odd:grid-cols-2 lg:last:odd:gap-x-8"
            >
              <ExamplePreview
                slug={slug}
                className="lg:group-odd:group-last:rounded-tr-none lg:group-odd:group-last:rounded-l-xl lg:group-odd:group-last:border-r lg:group-odd:group-last:border-b-0"
              />
              <div className="grid content-center gap-4 p-5">
                <div>
                  <h2 className="text-lg font-semibold">
                    {/* Covers the whole card, under the links to the components. */}
                    <Link
                      href={`/examples/${slug}`}
                      className="flex items-center gap-2 outline-none after:absolute after:inset-0"
                    >
                      {title}
                      <ArrowRight className="size-4 transition-transform duration-(--duration-base) group-hover:translate-x-1" />
                    </Link>
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">{description}</p>
                </div>
                <ul aria-label="Made with" className="flex flex-wrap gap-1.5">
                  {components.map((component) => (
                    <li key={component} className="relative z-10">
                      <Badge asChild variant="outline">
                        <Link href={`/components/${component}`} className="hover:bg-accent">
                          {titleOf(component)}
                        </Link>
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
