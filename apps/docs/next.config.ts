import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Components are consumed as source, exactly as the shadcn registry ships them.
  transpilePackages: ["@eira/ui"],
  // Only used at build time, to read the demos' source for their code tabs.
  serverExternalPackages: ["typescript"],
};

export default nextConfig;
