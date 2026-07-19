import { defineConfig, mergeConfig } from "vitest/config";
import { playwright } from "@vitest/browser-playwright";
import viteConfig from "./vite.config";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      globals: true,

      // Two projects = the Testing Trophy in config form.
      //
      // `unit`    → pure logic (composables, helpers). Runs in Node, no DOM,
      //             blazing fast. Files: src/**/*.test.ts
      // `browser` → component tests. Runs the real component in Chromium via
      //             Playwright Browser Mode, so Teleport / matchMedia / element
      //             visibility are real. Files: src/**/*.spec.ts
      //
      // The two are disjoint by extension (.test.ts vs .spec.ts), so neither
      // project picks up the other's files. Playwright e2e lives in tests/ and
      // is run separately via `pnpm test:e2e`.
      projects: [
        {
          extends: true, // inherit root vite plugins (@nuxt/ui, alias, tailwind)
          test: {
            name: "unit",
            environment: "node",
            include: ["src/**/*.test.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "browser",
            include: ["src/**/*.spec.ts"],
            // Stateless globals (Nuxt UI) registered once; see browser-setup.ts.
            setupFiles: ["./src/test/browser-setup.ts"],
            browser: {
              enabled: true,
              headless: true,
              // Pin the locale: CI runners with a POSIX system locale make
              // Chromium report navigator.language as "en-US@posix", which is
              // not a valid BCP 47 tag and crashes Intl.DateTimeFormat.
              provider: playwright({ contextOptions: { locale: "en-US" } }),
              instances: [{ browser: "chromium" }],
            },
          },
        },
      ],
    },
  }),
);
