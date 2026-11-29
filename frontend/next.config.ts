import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  output: "standalone",
  // Allows CI/build verification to use an isolated output while a running
  // instance is serving the regular .next directory.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
