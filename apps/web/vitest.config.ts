import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      globals: true,
      pool: "threads",
      // Vitest owns `src/**/*.test.ts` (unit + component). Playwright owns
      // `tests/**/*.spec.ts` (e2e). Scoping here keeps the two runners from
      // fighting over each other's files.
      include: ["src/**/*.test.ts"],
    },
  }),
);
