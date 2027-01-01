import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    env: {
      // Tests use their own database and never read the app's DB_URI.
      DB_URI: process.env.TEST_DB_URI ?? "mongodb://127.0.0.1:27017",
      DB_NAME: "perplexity-test",
    },
  },
});
