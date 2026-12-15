import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Components are consumed as source, exactly as the shadcn registry ships them.
  transpilePackages: ["@eira/ui"],
};

export default nextConfig;
