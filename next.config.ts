import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Policy files are read with a computed path, which file tracing cannot see.
  outputFileTracingIncludes: {
    "/policies": ["./content/policies/**/*.md"],
    "/policies/\\[slug\\]": ["./content/policies/**/*.md"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
