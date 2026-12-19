import type { MetadataRoute } from "next";
import { absolute, isPublic } from "~/app/_lib/site";

export default function robots(): MetadataRoute.Robots {
  if (!isPublic) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/" }, sitemap: absolute("/sitemap.xml") };
}
