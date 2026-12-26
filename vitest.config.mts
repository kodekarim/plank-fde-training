import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    alias: {
      "@/": new URL("./src/", import.meta.url).pathname,
    },
    // Every test uses the in-memory database, whatever DATABASE_URL is set to locally.
    env: {
      DATABASE_URL: "memory://",
    },
  },
});
