import path from "node:path";
import type { NextConfig } from "next";

const siteRoot = path.join(__dirname);
const workspaceModules = path.join(__dirname, "..", "node_modules");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    // Keep the public site isolated from the WorkBot app at the workspace root.
    root: siteRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    // pnpm stores packages above site/, so Turbopack must follow those symlinks.
    turbopackAdditionalRoots: {
      workspaceModules: {
        path: workspaceModules,
      },
    },
  },
};

export default nextConfig;
