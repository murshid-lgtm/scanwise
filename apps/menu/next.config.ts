import path from "path";
import type { NextConfig } from "next";

const root = path.join(__dirname, "../..");

const nextConfig: NextConfig = {
  // shared code lives in packages/core (imported as @core/...)
  experimental: { externalDir: true },
  outputFileTracingRoot: root,
  turbopack: { root },
};

export default nextConfig;
