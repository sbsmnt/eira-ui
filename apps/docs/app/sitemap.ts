import type { MetadataRoute } from "next";
import { componentPages } from "~/app/_components/component-pages";
import { absolute, isPublic, isStatic } from "~/app/_lib/site";
import { examples } from "~/app/examples/_components/examples";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!isPublic) return [];
  return [
    "",
    "/ai",
    "/animated-icons",
    "/themes",
    "/examples",
    ...examples.map(({ slug }) => `/examples/${slug}`),
    ...componentPages.map(({ slug }) => `/components/${slug}`),
  ].map((path) => ({ url: absolute(isStatic ? `${path}/` : path) }));
}
