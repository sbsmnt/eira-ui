import type { Metadata } from "next";

/**
 * Where the docs live, such as "https://eira.example". Set SITE_URL when building for the real
 * address, and everything that needs it follows: the install steps, llms.txt, the sitemap,
 * canonical links and share images. Until then, search engines are asked to stay away.
 */
export const siteUrl = process.env.SITE_URL?.trim().replace(/\/+$/, "") || null;

/** Only the real site should be found, not a preview of it. */
export const isPublic =
  siteUrl !== null && (process.env.VERCEL_ENV ?? "production") === "production";

/** The whole address of a path, or just the path while the site has no address. */
export const absolute = (path: string) => `${siteUrl ?? ""}${path}`;

/** What goes in components.json. The {name} is filled in by the shadcn CLI. */
export const registryUrl = `${siteUrl ?? "https://<docs-url>"}/r/{name}.json`;
export const registryConfig = `"registries": {\n  "@eira": "${registryUrl}"\n}`;

/** A page's title and description, for search results and for links shared elsewhere. */
export function pageMetadata({
  title,
  description,
  path,
  image = "eira",
  markdown,
}: {
  title: string;
  description: string;
  path: string;
  /** The name of its picture in /og. */
  image?: string;
  /** The same page as Markdown. */
  markdown?: string;
}): Metadata {
  const picture = { url: `/og/${image}.png`, width: 1200, height: 630, alt: title };
  return {
    title,
    description,
    alternates: {
      canonical: siteUrl ? path : undefined,
      types: markdown ? { "text/markdown": markdown } : undefined,
    },
    openGraph: {
      title,
      description,
      url: siteUrl ? path : undefined,
      siteName: "Eira",
      type: "website",
      images: [picture],
    },
    twitter: { card: "summary_large_image", title, description, images: [picture] },
  };
}
