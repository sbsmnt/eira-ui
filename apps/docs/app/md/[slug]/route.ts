import { componentPages } from "~/app/_components/component-pages";
import { componentMarkdown } from "~/app/_lib/markdown";

// Served as /components/<slug>.md; next.config.ts points that here.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return componentPages.map(({ slug }) => ({ slug }));
}

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const text = componentMarkdown((await params).slug);
  if (!text) return new Response("Not found", { status: 404 });
  return new Response(text, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // For reading, not for search results: the page itself belongs there.
      "X-Robots-Tag": "noindex",
    },
  });
}
