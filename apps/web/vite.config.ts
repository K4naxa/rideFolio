import { fileURLToPath, URL } from "node:url";

import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";
import vueDevTools from "vite-plugin-vue-devtools";
import { VitePWA } from "vite-plugin-pwa";
import ui from "@nuxt/ui/vite";

// Vitest sets this when it loads the (inherited) Vite config. Dev-only plugins
// below are disabled under test — Vite ignores falsy plugin entries.
const isVitest = process.env.VITEST === "true";

export default defineConfig({
  plugins: [
    vue(),
    ui({
      // Build-time allowlist of color aliases Nuxt UI generates variants for.
      // Anything not listed here can't be used as a `color` prop on components.
      theme: {
        colors: ["primary", "secondary", "success", "info", "warning", "error", "refill", "maintenance"],
      },
      ui: {
        colors: {
          // primary: "#DB9824FF",
          primary: "amber",
          neutral: "new" as "neutral",
          // Maps the `refill` alias to the --color-refill-* palette (main.css).
          refill: "refill",
          maintenance: "maintenance",
        },
        container: {
          base: "max-w-370 p-4 sm:p-6 lg:p-8",
        },
        modal: {
          slots: {
            overlay: "bg-black/50! backdrop-blur-sm pt-[env(safe-area-inset-top)] ",
          },
        },
        formField: {
          slots: {
            label: "text-muted text-xs font-semibold",
          },
        },
        slideover: {
          slots: {
            content: "pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]",
          },
        },
        drawer: {
          slots: {
            content: "bottom-safe-area drawer-max-h! ",
            overlay: "bg-black/50! backdrop-blur-sm fixed",
          },
        },

        input: {
          defaultVariants: {
            size: "xl",
          },
        },
        inputNumber: {
          defaultVariants: {
            size: "xl",
          },
          variants: {
            size: {},
          },
        },
        inputDate: {
          defaultVariants: {
            size: "xl",
          },
        },
        textarea: {
          defaultVariants: {
            size: "md",
          },
        },

        empty: {
          defaultVariants: {
            variant: "soft",
          },
          variants: {
            variant: {
              soft: {
                title: "text-toned",
                description: "text-muted",
              },
            },
          },
        },
      },
    }),
    tailwindcss(),
    isVitest
      ? null
      : vueDevTools({
          launchEditor: "webstorm",
        }),
    VitePWA({
      registerType: "prompt",
      manifest: false,
      includeAssets: ["favicon.ico", "logo.svg"],
      devOptions: {
        enabled: false,
      },
      workbox: {
        cleanupOutdatedCaches: true,
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff,woff2}"],
        runtimeCaching: [
          {
            urlPattern: /\/api\/files\/.*/,
            handler: "CacheFirst",
            options: {
              cacheName: "file-cache",
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /\/api\/auth\/.*/,
            handler: "NetworkOnly",
            method: "GET",
          },
          {
            urlPattern: /\/api\/auth\/.*/,
            handler: "NetworkOnly",
            method: "POST",
          },
          {
            urlPattern: /\/api\/.*/,
            handler: "NetworkOnly",
            options: {
              cacheName: "default-cache",
            },
          },
        ],
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  server: {
    host: "0.0.0.0",
    port: 5173,
    proxy: {
      "/api": {
        // Defaults to the normal dev API port. The e2e webServer sets BACKEND_URL
        // (see playwright.config.ts) so the proxy follows wherever the test API boots.
        target: process.env.BACKEND_URL || "http://localhost:3001",
        changeOrigin: true,
        secure: false,
      },
    },
    watch: {
      ignored: ["**/tests/.output/**", "**/tests/**/test-results/**", "**/*.spec.*"],
    },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  optimizeDeps: {
    include: ["reka-ui", "zod"],
  },
});
