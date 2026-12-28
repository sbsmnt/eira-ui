import { absolute, isStatic, siteUrl } from "./site";

/**
 * What a page is, in the words of schema.org, for search engines and AI assistants. It only says
 * what the page itself does, and it's left out while the site has no address to point to.
 */

type Thing = { "@type": string; [property: string]: unknown };

/** The address of a page as the sitemap has it. */
export const pageUrl = (path: string) => absolute(isStatic && path !== "/" ? `${path}/` : path);

const id = (name: string) => `${siteUrl}/#${name}`;
export const eira = { "@id": id("eira") };
export const website = { "@id": id("website") };

/** The things other pages refer to. They're described on the home page. */
export const siteThings = (description: string): Thing[] => [
  { "@type": "WebSite", ...website, name: "Eira", url: pageUrl("/"), description, about: eira },
  {
    "@type": "SoftwareApplication",
    ...eira,
    name: "Eira",
    url: pageUrl("/"),
    description,
    image: absolute("/og/eira.png"),
    applicationCategory: "DeveloperApplication",
    applicationSubCategory: "React component library",
    operatingSystem: "Any",
    softwareRequirements: "React 19, Tailwind CSS v4",
    license: "https://opensource.org/license/mit",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
  },
];

/** The way to a page from the home page, which comes first by itself. */
export const breadcrumbs = (...trail: { name: string; path: string }[]): Thing => ({
  "@type": "BreadcrumbList",
  itemListElement: [{ name: "Eira", path: "/" }, ...trail].map(({ name, path }, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name,
    item: pageUrl(path),
  })),
});

export function StructuredData({ things }: { things: Thing[] }) {
  if (!siteUrl) return null;
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": things });
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: our own text, with < escaped
      dangerouslySetInnerHTML={{ __html: json.replaceAll("<", "\\u003c") }}
    />
  );
}
