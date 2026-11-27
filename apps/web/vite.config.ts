import { fileURLToPath, URL } from "node:url";

import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";
import vueDevTools from "vite-plugin-vue-devtools";
import { VitePWA } from "vite-plugin-pwa";
import ui from "@nuxt/ui/vite";
// import { analyzer } from "vite-bundle-analyzer";

// Vitest sets this when it loads the (inherited) Vite config. Dev-only plugins
// below are disabled under test — Vite ignores falsy plugin entries.
const isVitest = process.env.VITEST === "true";

/* Nuxt UI tints several neutral fills with opacity (`bg-elevated/50`), which
   lets the layer below bleed through. These re-declare the same classes solid;
   tailwind-variants merges them over the defaults, so the opaque one wins.
   Surfaces themselves come from the `surface-N` utilities in main.css. */
const solidSoftInput = {
  variants: {
    variant: {
      soft: "bg-elevated disabled:bg-muted",
      subtle: "bg-muted! disabled:opacity/50",
    },
  },
};
const solidMenuItem = "data-highlighted:before:bg-elevated data-[state=open]:before:bg-elevated";

export default defineConfig({
  plugins: [
    vue(),
    ui({
      theme: {
        colors: ["primary", "secondary", "success", "info", "warning", "error"],
      },
      ui: {
        colors: {
          primary: "amber",
          // Typed as Tailwind's neutrals only, but resolved at runtime as
          // var(--color-ash-N), which main.css defines statically.
          neutral: "ash" as "stone",
          info: "ash",
        },
        container: {
          base: " max-w-full w-full mx-auto px-4 sm:px-6 lg:px-6",
        },

        /*
          Field labels are sentence case at reading size, not mono caps: caps made every
          label look like a section header, so a form had no hierarchy. Most fields are
          required, so the asterisk is switched off and the few optional fields say so
          with `hint="Optional"` instead — marking the minority is quieter than a red
          star on nearly every label.
        */
        formField: {
          slots: {
            label: "text-default text-sm font-medium",
            hint: "text-dimmed text-xs",
            description: "text-muted text-xs",
            help: "text-dimmed text-xs ",
            error: "text-error text-xs",
          },
          variants: {
            required: {
              true: { label: "after:content-none" },
            },
          },
        },

        badge: {
          defaultVariants: {
            variant: "soft",
            color: "neutral",
          },
        },

        kbd: {
          base: "font-mono rounded-sm",
        },

        button: {
          compoundVariants: [
            { color: "neutral", variant: ["soft", "subtle"], class: "hover:bg-accented active:bg-accented" },
          ],
          defaultVariants: {
            size: "md",
            color: "neutral",
            variant: "outline",
          },
        },

        card: {
          slots: {
            root: "rounded-lg surface-2 ring-0",
            header: "px-5 py-4",
            body: "px-5 py-4",
            footer: "px-5 py-4",
          },
          variants: { variant: { soft: { root: "bg-default" }, subtle: { root: "bg-default" } } },
        },

        alert: {
          slots: {
            root: "rounded-lg",
            title: "font-semibold",
            description: "text-sm",
          },
        },

        toast: {
          slots: {
            root: "rounded-lg",
            title: "font-semibold text-sm",
            description: "text-muted text-xs",
          },
        },

        skeleton: {
          base: "bg-accented rounded-md",
        },

        separator: {
          slots: {
            border: "border-muted",
            label: "mono-label",
          },
        },

        avatar: {
          slots: {
            fallback: "font-mono uppercase font-medium",
          },
        },

        toaster: {
          slots: {
            base: "surface-3",
          },
          compoundVariants: [
            {
              position: ["top-left", "top-center", "top-right"],
              class: { viewport: "top-[calc(var(--safe-area-top)+(--spacing(4)))]" },
            },
            {
              position: ["bottom-left", "bottom-center", "bottom-right"],
              class: { viewport: "bottom-[calc(var(--safe-area-bottom)+(--spacing(4)))]" },
            },
          ],
        },

        user: {
          slots: {
            name: "font-medium text-sm",
            description: "text-muted text-xs",
          },
        },

        chip: {
          slots: {
            base: "rounded-full",
          },
        },

        input: {
          ...solidSoftInput,
          defaultVariants: {
            size: "xl",
            variant: "subtle",
          },
        },

        inputNumber: {
          ...solidSoftInput,
          slots: {
            base: "font-mono tabular-nums ",
          },
          defaultVariants: {
            size: "xl",
            variant: "subtle",
          },
        },
        inputDate: {
          ...solidSoftInput,
          slots: {},
          defaultVariants: {
            size: "xl",
            variant: "subtle",
          },
        },
        inputTime: {
          ...solidSoftInput,
          slots: {},
          defaultVariants: {
            size: "xl",
            variant: "subtle",
          },
        },
        inputMenu: {
          ...solidSoftInput,
          slots: {
            item: "data-highlighted:not-data-disabled:before:bg-muted",
          },
          defaultVariants: {
            size: "xl",
            variant: "subtle",
          },
        },
        inputTags: {
          slots: {},
          defaultVariants: {
            size: "xl",
          },
        },
        pinInput: {
          slots: {},
          defaultVariants: {
            size: "xl",
          },
        },
        textarea: {
          ...solidSoftInput,
          slots: {},
          defaultVariants: {
            size: "md",
            variant: "subtle",
          },
        },
        editor: {
          slots: {
            // UEditor declares no font size, so it inherits the wrapping UFormField's
            // (md -> text-sm = 14px) and iOS zooms the viewport on focus. 16px is the
            // threshold; the theme's heading/code sizes are arbitrary variants and still win.
            base: "text-base!",
          },
        },
        select: {
          slots: {
            item: "data-highlighted:not-data-disabled:before:bg-accented",
          },
          defaultVariants: {
            size: "xl",
          },
        },

        selectMenu: {
          slots: {
            item: "data-highlighted:not-data-disabled:before:bg-accented",
          },
          defaultVariants: {
            size: "xl",
          },
        },

        // Design checkboxes are 14–18px with a 4–5px radius — never circular.
        checkbox: {
          slots: {
            base: "rounded-sm",
          },
          defaultVariants: {
            size: "md",
          },
        },
        radioGroup: {
          slots: {
            label: "text-sm font-medium",
            description: "text-muted text-xs",
          },
        },
        switch: {
          slots: {
            label: "text-sm font-medium",
            description: "text-muted text-xs",
          },
        },

        /* ══ Overlays ══════════════════════════════════════════════════════════ */

        modal: {
          slots: {
            title: "text-lg",
            overlay: "bg-black/50! backdrop-blur-sm pt-[env(safe-area-inset-top)] ",
            content: "rounded-2xl! surface-2 border border-default ring-0",
            description: "text-muted text-sm",
          },
        },
        slideover: {
          slots: {
            overlay: "bg-black/50! backdrop-blur-sm",
            content: "surface-2 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ring-0 border-default",
            title: "text-lg font-semibold tracking-tight",
            description: "text-muted text-sm",
          },
        },
        drawer: {
          slots: {
            content: "pb-[env(safe-area-inset-bottom)] surface-2 rounded-t-2xl! border-t border-default ring-0",
            overlay: "bg-black/50! backdrop-blur-sm fixed",
            title: "text-lg font-semibold tracking-tight",
            description: "text-muted text-sm",
            header: "shrink-0",

            body: "min-h-0 -mx-2 px-2 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain",

            footer: "border-t -mx-4 px-4 pt-4 shrink-0",
          },
        },
        popover: {
          slots: {
            content: "rounded-lg surface-2 border border-default ring-0",
          },
        },
        tooltip: {
          slots: {
            content: "rounded-md border border-default surface-3 ring-0 text-xs",
            text: "text-highlighted",
          },
        },
        dropdownMenu: {
          slots: {
            content: "rounded-lg border border-default surface-2 ring-0",
            separator: "bg-border",
          },
          variants: { active: { false: { item: solidMenuItem } } },
        },
        contextMenu: {
          slots: {
            content: "rounded-lg border border-default surface-3 ring-0",
            item: "rounded-md text-sm",
            label: "mono-label",
          },
          variants: { active: { false: { item: solidMenuItem } } },
        },

        navigationMenu: {
          slots: {
            link: "rounded-lg text-sm font-medium",
          },
          variants: { active: { false: { childLink: "hover:before:bg-elevated" } } },
          compoundVariants: [
            {
              variant: "pill",
              disabled: false,
              class: { link: "hover:before:bg-elevated data-[state=open]:before:bg-elevated" },
            },
          ],
        },
        accordion: {
          slots: {
            item: "border-muted",
            trigger: "text-sm font-medium",
          },
        },
        stepper: {
          slots: {
            title: "text-sm font-medium",
            description: "text-muted text-xs",
          },
        },
        pagination: {
          slots: {
            item: "rounded-md font-mono",
          },
        },

        /* ══ Data display ══════════════════════════════════════════════════════ */

        table: {
          slots: {
            th: "mono-label",
            td: "text-sm",
            tr: "border-muted",
          },
        },
        progress: {
          slots: {
            base: "rounded-full",
            indicator: "rounded-full",
            status: "font-mono text-xs tabular-nums",
          },
        },
        timeline: {
          slots: {
            title: "text-sm font-medium",
            description: "text-muted text-xs",
            date: "mono-label",
          },
        },

        fileUpload: {
          variants: { dropzone: { true: "data-[dragging=true]:bg-elevated" } },
          compoundVariants: [{ interactive: true, disabled: false, class: "hover:bg-elevated" }],
        },

        empty: {
          defaultVariants: {
            variant: "naked",
          },
          variants: {
            variant: {
              naked: {
                avatar: "bg-primary/10 text-toned rounded [&_svg]:size-4.5",
                title: "text-normal",
                description: "text-muted",
              },
            },
          },
        },
      },
    }),
    tailwindcss(),
    // analyzer(),
    isVitest ? null : vueDevTools({}),
    VitePWA({
      registerType: "prompt",
      manifest: false,
      includeAssets: ["favicon.ico", "logo.svg"],
      devOptions: {
        enabled: false,
      },
      workbox: {
        cleanupOutdatedCaches: true,
        /* woff2 only: Fontsource lists a .woff fallback in every src, so those
           files land in dist but no browser that supports service workers will
           ever request them. Precaching them doubled the font payload. */
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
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
