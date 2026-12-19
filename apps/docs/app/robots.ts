import type { MetadataRoute } from "next";
import { absolute, isPublic } from "~/app/_lib/site";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  // Reading is always fine, so link previews and agents work at a test address too. What keeps a
  // site out of search results is the noindex header in next.config.ts, and crawlers only see
  // that if they're let in.
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: isPublic ? absolute("/sitemap.xml") : undefined,
  };
}
