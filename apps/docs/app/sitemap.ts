import type { MetadataRoute } from "next";
import { componentPages } from "~/app/_components/component-pages";
import { componentChanged, lastChanged } from "~/app/_lib/last-changed";
import { absolute, isPublic, isStatic } from "~/app/_lib/site";
import { examples } from "~/app/examples/_components/examples";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!isPublic) return [];
  const docs = "apps/docs/app";
  const pages: [path: string, changed?: string][] = [
    ["", lastChanged(`${docs}/(docs)/page.tsx`, `${docs}/_components/component-pages.ts`)],
    ["/ai", lastChanged(`${docs}/(docs)/ai`)],
    ["/faq", lastChanged(`${docs}/(docs)/faq`, `${docs}/_lib/questions.ts`)],
    ["/animated-icons", lastChanged(`${docs}/animated-icons`)],
    ["/themes", lastChanged(`${docs}/themes`)],
    ["/examples", lastChanged(`${docs}/examples/page.tsx`, `${docs}/examples/_components`)],
    ...examples.map(({ slug }): [string, string?] => [
      `/examples/${slug}`,
      lastChanged(`${docs}/examples/(pages)/${slug}`),
    ]),
    ...componentPages.map(({ slug, showcase }): [string, string?] => [
      `/components/${slug}`,
      componentChanged(slug, showcase),
    ]),
  ];
  return pages.map(([path, lastModified]) => ({
    url: absolute(isStatic ? `${path}/` : path),
    lastModified,
  }));
}
