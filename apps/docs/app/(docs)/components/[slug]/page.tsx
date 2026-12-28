import { CodeBlock } from "@eira/ui/components/code-block";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { componentGuidance } from "~/app/_components/component-guidance";
import { componentPages, findComponentPage } from "~/app/_components/component-pages";
import { componentParts } from "~/app/_components/component-parts";
import { DemoCodeProvider } from "~/app/_components/demo";
import { InstallCommand } from "~/app/_components/install-command";
import { PageForAgents } from "~/app/_components/page-for-agents";
import { PartsReference } from "~/app/_components/parts-reference";
import { plainText, RichText } from "~/app/_components/rich-text";
import { Showcase } from "~/app/_components/showcases";
import { getDemoCode, getUsage } from "~/app/_lib/demo-source";
import { getBuiltOn, getLibraries } from "~/app/_lib/dependencies";
import { componentChanged } from "~/app/_lib/last-changed";
import { markdownPath } from "~/app/_lib/markdown";
import { absolute, pageMetadata } from "~/app/_lib/site";
import { breadcrumbs, eira, pageUrl, StructuredData, website } from "~/app/_lib/structured-data";

type Props = { params: Promise<{ slug: string }> };

// Every page is built ahead of time; an unknown slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return componentPages.map((page) => ({ slug: page.slug }));
}

/** The description, with what kind of thing it is where search results have room for it. */
function searchDescription(description: string) {
  const text = plainText(description);
  const longer = `${text} A React component, installed with the shadcn CLI.`;
  return longer.length <= 160 ? longer : text;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = findComponentPage((await params).slug);
  if (!page) return {};
  return pageMetadata({
    title: `${componentGuidance[page.slug]?.title ?? page.title} — Eira`,
    description: searchDescription(page.description),
    path: `/components/${page.slug}`,
    image: `component-${page.slug}`,
    markdown: markdownPath(page.slug),
  });
}

function Heading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-32 text-xl font-semibold tracking-tight lg:scroll-mt-20">
      {children}
    </h2>
  );
}

export default async function ComponentPage({ params }: Props) {
  const { slug } = await params;
  const page = findComponentPage(slug);
  if (!page) notFound();

  const guidance = componentGuidance[slug];
  const usage = getUsage(slug);
  const libraries = getLibraries(slug);
  const builtOn = getBuiltOn(slug);
  // Motion is in almost everything; a component with nothing else says so plainly.
  const onlyMotion = libraries.every((library) => library.name === "motion");
  const demos = getDemoCode(page.showcase);
  const code = Object.fromEntries(demos.map((demo) => [demo.title, demo.code]));
  // The showcase's first demo is the featured example under the title; the rest follow
  // under Examples.
  const featured = demos[0]?.title;
  const index = componentPages.indexOf(page);
  const previous = componentPages[index - 1];
  const next = componentPages[index + 1];

  return (
    <article className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <StructuredData
        things={[
          {
            "@type": "TechArticle",
            headline: plainText(guidance?.title ?? page.title),
            description: plainText(page.description),
            url: pageUrl(`/components/${slug}`),
            image: absolute(`/og/component-${slug}.png`),
            dateModified: componentChanged(slug, page.showcase),
            inLanguage: "en",
            about: eira,
            isPartOf: website,
          },
          breadcrumbs({ name: page.title, path: `/components/${slug}` }),
        ]}
      />
      <header>
        <p className="text-sm text-muted-foreground">
          <Link href="/#components" className="hover:text-foreground">
            Components
          </Link>
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">{page.title}</h1>
        <p className="mt-3 max-w-3xl text-lg text-muted-foreground">
          <RichText>{page.description}</RichText>
        </p>
        <div className="mt-5">
          <PageForAgents path={markdownPath(slug)} />
        </div>
      </header>

      {featured && (
        <section aria-label={`${page.title} example`} className="-mt-4">
          <DemoCodeProvider code={code} only={featured}>
            <Showcase slug={slug} />
          </DemoCodeProvider>
        </section>
      )}

      {guidance && (
        <section aria-labelledby="when" className="grid max-w-3xl gap-4">
          <Heading id="when">When to use it</Heading>
          <ul className="grid list-disc gap-1.5 pl-5 marker:text-muted-foreground">
            {guidance.use.map((reason) => (
              <li key={reason}>Use it {reason}.</li>
            ))}
          </ul>
          <div>
            <h3 className="text-sm font-medium">Something else may suit better</h3>
            <ul className="mt-2 grid gap-1.5 text-sm text-muted-foreground">
              {guidance.instead.map(([need, other]) => (
                <li key={need}>
                  To {need}, use{" "}
                  <Link
                    href={`/components/${other}`}
                    className="font-medium text-foreground underline underline-offset-2"
                  >
                    {findComponentPage(other)?.title}
                  </Link>
                  .
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section aria-labelledby="install" className="grid gap-3">
        <Heading id="install">Install</Heading>
        <InstallCommand name={slug} />
        <p className="text-xs text-muted-foreground">
          Needs the <code>@eira</code> registry set up first; see{" "}
          <Link href="/#install" className="underline underline-offset-2 hover:text-foreground">
            Install
          </Link>
          .
        </p>
      </section>

      {usage && (
        <section aria-labelledby="usage" className="grid gap-3">
          <Heading id="usage">Usage</Heading>
          <CodeBlock code={usage} lang="tsx" />
        </section>
      )}

      {demos.length > 1 && (
        <section aria-labelledby="examples" className="grid gap-8">
          <div>
            <Heading id="examples">Examples</Heading>
            <p className="mt-1 text-sm text-muted-foreground">
              Each one is live; the code below it is a complete example you can copy.
            </p>
          </div>
          <DemoCodeProvider code={code} skip={featured}>
            <Showcase slug={slug} />
          </DemoCodeProvider>
        </section>
      )}

      {componentParts[slug] && (
        <section aria-labelledby="parts" className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <div>
            <Heading id="parts">Parts</Heading>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
              Everything you can import, and the props each part adds. They also take{" "}
              <code>className</code> and the usual attributes of the element they render.
            </p>
          </div>
          <PartsReference slug={slug} />
        </section>
      )}

      <section aria-labelledby="dependencies" className="grid gap-3">
        <Heading id="dependencies">Dependencies</Heading>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {libraries.length === 0
            ? "No third-party libraries: it needs only React and Eira's theme."
            : onlyMotion
              ? "No third-party libraries beyond Motion, which animates it."
              : "The third-party libraries it uses, installed with it by the shadcn CLI."}
        </p>
        {page.dependencyNote && (
          <p className="max-w-3xl text-sm text-muted-foreground">
            <RichText>{page.dependencyNote}</RichText>
          </p>
        )}
        {libraries.length > 0 && (
          <ul className="divide-y overflow-hidden rounded-lg border text-sm">
            {libraries.map((library) => (
              <li
                key={library.name}
                className="grid gap-x-4 gap-y-0.5 px-4 py-2.5 sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_auto] sm:items-center"
              >
                <a
                  href={library.url}
                  target="_blank"
                  rel="noreferrer"
                  className="truncate font-mono text-[0.8125rem] font-medium underline-offset-2 hover:underline"
                >
                  {library.name}
                </a>
                <span className="text-muted-foreground">{library.purpose}</span>
                <span className="text-xs text-muted-foreground">
                  {library.via ? (
                    <>
                      through{" "}
                      {findComponentPage(library.via.name) ? (
                        <Link
                          href={`/components/${library.via.name}`}
                          className="underline underline-offset-2 hover:text-foreground"
                        >
                          {library.via.title}
                        </Link>
                      ) : (
                        library.via.title
                      )}
                    </>
                  ) : (
                    "used directly"
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        {builtOn.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Built on{" "}
            {builtOn.map((dependency, position) => (
              <span key={dependency.name}>
                {position > 0 && (position === builtOn.length - 1 ? " and " : ", ")}
                {findComponentPage(dependency.name) ? (
                  <Link
                    href={`/components/${dependency.name}`}
                    className="font-medium text-foreground underline-offset-2 hover:underline"
                  >
                    {dependency.title}
                  </Link>
                ) : dependency.name.startsWith("icon-") ? (
                  <Link
                    href="/animated-icons"
                    className="font-medium text-foreground underline-offset-2 hover:underline"
                  >
                    {dependency.title}
                  </Link>
                ) : (
                  <span className="font-medium text-foreground">{dependency.title}</span>
                )}
              </span>
            ))}
            , installed with it.
          </p>
        )}
      </section>

      <nav aria-label="More components" className="grid gap-3 border-t pt-8 sm:grid-cols-2">
        {previous ? (
          <Link
            href={`/components/${previous.slug}`}
            className="group grid gap-1 rounded-xl border p-4 outline-none transition-colors duration-(--duration-fast) hover:border-ring/50 focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ArrowLeft aria-hidden="true" className="size-3.5" /> Previous
            </span>
            <span className="font-medium">{previous.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            href={`/components/${next.slug}`}
            className="group grid gap-1 rounded-xl border p-4 text-right outline-none transition-colors duration-(--duration-fast) hover:border-ring/50 focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            <span className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
              Next <ArrowRight aria-hidden="true" className="size-3.5" />
            </span>
            <span className="font-medium">{next.title}</span>
          </Link>
        )}
      </nav>
    </article>
  );
}
