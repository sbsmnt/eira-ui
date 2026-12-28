import type { Metadata } from "next";

/**
 * Where the docs live, such as "https://eira-ui.com". Set SITE_URL when building for the real
 * address, and everything that needs it follows: the install steps, llms.txt, the sitemap,
 * canonical links and share images. Until then, search engines are asked not to list it.
 */
export const siteUrl = process.env.SITE_URL?.trim().replace(/\/+$/, "") || null;

/** Set SITE_HIDDEN=1 to keep a working site out of search results, such as at a test address. */
const isHidden = !["", "0", "false"].includes(process.env.SITE_HIDDEN?.trim().toLowerCase() ?? "");

/** Only the real site should be found, not a preview of it or one that's being tested. */
export const isPublic =
  siteUrl !== null && !isHidden && (process.env.VERCEL_ENV ?? "production") === "production";

/** Built as plain files, by `pnpm build:static`. Pages are folders then, so they end in a slash. */
export const isStatic = process.env.STATIC_EXPORT === "1";

/** The whole address of a path, or just the path while the site has no address. */
export const absolute = (path: string) => `${siteUrl ?? ""}${path}`;

/** What goes in components.json. The {name} is filled in by the shadcn CLI. */
export const registryUrl = `${siteUrl ?? "https://<docs-url>"}/r/{name}.json`;
export const registryConfig = `"registries": {\n  "@eira": "${registryUrl}"\n}`;

/** The home page's own, and what a page without one falls back to. */
export const siteTitle = "Eira — React design system for shadcn, with motion";
export const siteDescription =
  "A free React design system with motion built in: accessible components and animated icons for Tailwind CSS, installed as source with the shadcn CLI.";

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
