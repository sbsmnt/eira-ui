import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Components are consumed as source, exactly as the shadcn registry ships them.
  transpilePackages: ["@eira/ui"],
  // Only used at build time, to read the demos' source for their code tabs.
  serverExternalPackages: ["typescript"],
  // Any component's page as Markdown: add .md to its address.
  rewrites: async () => ({
    beforeFiles: [{ source: "/components/:slug([a-z0-9-]+)\\.md", destination: "/md/:slug" }],
    afterFiles: [],
    fallback: [],
  }),
};

export default nextConfig;
