import { CodeBlock } from "@eira/ui/components/code-block";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { componentPages, findComponentPage } from "~/app/_components/component-pages";
import { DemoCodeProvider } from "~/app/_components/demo";
import { InstallCommand } from "~/app/_components/install-command";
import { plainText, RichText } from "~/app/_components/rich-text";
import { Showcase } from "~/app/_components/showcases";
import { getDemoCode, getUsage } from "~/app/_lib/demo-source";

type Props = { params: Promise<{ slug: string }> };

// Every page is built ahead of time; an unknown slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return componentPages.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = findComponentPage((await params).slug);
  if (!page) return {};
  return { title: `${page.title} — Eira`, description: plainText(page.description) };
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

  const usage = getUsage(slug);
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
      </header>

      {featured && (
        <section aria-label={`${page.title} example`} className="-mt-4">
          <DemoCodeProvider code={code} only={featured}>
            <Showcase slug={slug} />
          </DemoCodeProvider>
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
