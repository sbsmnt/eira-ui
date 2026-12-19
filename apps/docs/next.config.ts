import type { NextConfig } from "next";
import { isPublic, isStatic } from "./app/_lib/site";

const serverOptions: NextConfig = {
  // Any component's page as Markdown: add .md to its address.
  rewrites: async () => ({
    beforeFiles: [{ source: "/components/:slug([a-z0-9-]+)\\.md", destination: "/md/:slug" }],
    afterFiles: [],
    fallback: [],
  }),
  // A header rather than only a tag, as llms.txt, Markdown and the registry have no HTML.
  headers: async () =>
    isPublic
      ? []
      : [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }],
};

const nextConfig: NextConfig = {
  // Components are consumed as source, exactly as the shadcn registry ships them.
  transpilePackages: ["@eira/ui"],
  // Only used at build time, to read the demos' source for their code tabs.
  serverExternalPackages: ["typescript"],
  // Plain files can't have rewrites or headers; scripts/build-static.mjs stands in for both. A
  // folder per page is what any server can serve without being set up for it.
  ...(isStatic ? { output: "export", trailingSlash: true } : serverOptions),
};

export default nextConfig;
