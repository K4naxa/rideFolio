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
      theme: {
        colors: ["primary", "secondary", "success", "info", "warning", "error"],
      },
      ui: {
        colors: {
          primary: "bone",
          neutral: "ash" as "neutral",
          secondary: "olive",
          success: "sage",
          warning: "olive",
          error: "clay",
          info: "ash",
        },
        container: {
          base: "max-w-wide w-full mx-auto px-4 sm:px-6 lg:px-6",
        },

        formField: {
          slots: {
            label: "mono-label text-dimmed text-2xs",
            description: "text-muted text-xs",
            help: "text-dimmed text-xs ",
            error: "text-error text-xs",
          },
        },

        badge: {
          slots: {
            base: "font-mono tracking-widest rounded-sm",
          },
          defaultVariants: {
            size: "sm",
            variant: "soft",
            color: "neutral",
          },
        },

        kbd: {
          base: "font-mono rounded-sm",
        },

        button: {
          slots: {
            base: "rounded-lg font-medium",
          },
          defaultVariants: {
            size: "md",
            color: "neutral",
            variant: "outline",
          },
        },

        fieldGroup: {
          base: "rounded-lg",
        },

        link: {
          base: "font-medium",
        },

        /* ══ Surfaces ══════════════════════════════════════════════════════════
           Design card: bg #201F1E (elevated), 1px alpha border, 10px radius.
           Nuxt UI ships `ring ring-default` on these, so the ring is zeroed
           rather than layered underneath a border.
           ═══════════════════════════════════════════════════════════════════ */

        card: {
          slots: {
            root: "rounded-lg bg-elevated ring-0 border border-default",
            header: "px-5 py-4",
            body: "px-5 py-4",
            footer: "px-5 py-4",
          },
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

        /* ══ Avatars ═══════════════════════════════════════════════════════════
           The design has NO circular avatars — every one is a squircle at
           roughly 30% of its size (34px→11px, 40px→13px, 44px→14px, 26px→8px).
           The only 999px radius in the whole design is a switch knob.
           ═══════════════════════════════════════════════════════════════════ */

        avatar: {
          slots: {
            fallback: "font-mono uppercase font-medium",
          },
        },

        toaster: {
          slots: {
            base: "bg-panel",
          },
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

        /* ══ Form controls ═════════════════════════════════════════════════════
           Design field: bg #201F1E (elevated), 1px alpha border, 9–10px radius,
           Space Grotesk 400 13px. Nuxt UI's `outline` variant uses `bg-default`
           (the PAGE background) plus a ring, which reads as inset rather than
           raised. The `!` on bg/ring is what overrides the variant classes.

           Caveat: this hits every variant, so a `variant="ghost"` input would
           also get an elevated fill. Move these into
           `variants.variant.outline` if that ever bites.
           ═══════════════════════════════════════════════════════════════════ */

        input: {
          slots: {
            base: "bg-elevated! ring-0! border border-default rounded-lg",
          },
          defaultVariants: {
            size: "xl",
          },
        },
        inputNumber: {
          slots: {
            base: "bg-elevated! ring-0! border border-default rounded-lg font-mono tabular-nums",
          },
          defaultVariants: {
            size: "xl",
          },
          variants: {
            size: {},
          },
        },
        inputDate: {
          slots: {
            base: "bg-elevated! ring-0! border border-default rounded-lg",
          },
          defaultVariants: {
            size: "xl",
          },
        },
        inputMenu: {
          slots: {
            base: "bg-elevated! ring-0! border border-default rounded-lg",
            content: "rounded-lg border border-default bg-panel ring-0",
          },
          defaultVariants: {
            size: "xl",
          },
        },
        inputTags: {
          slots: {
            base: "bg-elevated! ring-0! border border-default rounded-lg",
          },
          defaultVariants: {
            size: "xl",
          },
        },
        pinInput: {
          slots: {
            base: "bg-elevated! ring-0! border border-default rounded-lg font-mono",
          },
          defaultVariants: {
            size: "xl",
          },
        },
        textarea: {
          slots: {
            base: "bg-elevated! ring-0! border border-default rounded-lg",
          },
          defaultVariants: {
            size: "md",
          },
        },
        select: {
          slots: {
            base: "bg-elevated! ring-0! border border-default rounded-lg",
            content: "rounded-lg border border-default bg-panel ring-0",
          },
          defaultVariants: {
            size: "xl",
          },
        },
        selectMenu: {
          slots: {
            base: "bg-elevated! ring-0! border border-default rounded-lg",
            content: "rounded-lg border border-default bg-panel ring-0",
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
            overlay: "bg-black/50! backdrop-blur-sm pt-[env(safe-area-inset-top)] ",
            content: "rounded-2xl bg-panel  border border-default ring-0",
            title: "text-lg font-semibold tracking-tight",
            description: "text-muted text-sm",
          },
        },
        slideover: {
          slots: {
            content:
              "pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ring-0 border-default",
            title: "text-lg font-semibold tracking-tight",
            description: "text-muted text-sm",
          },
        },
        drawer: {
          slots: {
            /*
              The body owns the scrolling, not the container. Nuxt UI's default
              puts `overflow-y-auto` on the container, which makes header, body
              and footer scroll as one block — on a short screen the header
              leaves the top of the drawer and the footer is only reachable by
              scrolling. Turning that off and handing the overflow to the body
              pins the header and footer at their natural size.

              `min-h-0` on the body is the load-bearing half: `flex-1` alone is
              floored at the content height by `min-height: auto`, so the body
              would refuse to shrink and push the overflow back up to the
              container. `shrink-0` on header and footer stops the height-starved
              column from squeezing them below their content (the header's
              `min-h-8` floor would otherwise let its title spill over the body).
            */
            container: "bottom-safe-area pt-2 overflow-y-hidden",
            content: "drawer-max-h! bg-panel rounded-t-2xl border-t border-default ring-0",
            overlay: "bg-black/50! backdrop-blur-sm fixed",
            title: "text-lg font-semibold tracking-tight",
            description: "text-muted text-sm",
            header: "shrink-0",
            /*
              `overflow-x-hidden` because `overflow-y-auto` alone does not stay on
              one axis: CSS promotes the other from `visible` to `auto`, so the body
              silently becomes a horizontal scroll container too. Unlike the
              container it has no `p-4` to absorb a child that bleeds outward, so an
              8px negative margin is enough to make the drawer pan sideways.
            */
            body: "min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain",
            /*
              `-mx-4` cancels the container's default `p-4` so the top border
              spans the full width. A drawer that sets `container: p-0` must
              cancel it back with `mx-0` on the footer, or it hangs 16px past
              each edge and the drawer scrolls sideways.
            */
            footer: "border-t -mx-4 px-4 pt-4 shrink-0",
          },
        },
        popover: {
          slots: {
            content: "rounded-lg bg-panel border border-default ring-0",
          },
        },
        tooltip: {
          slots: {
            content: "rounded-md border border-default bg-panel ring-0 text-xs",
            text: "text-highlighted",
          },
        },
        dropdownMenu: {
          slots: {
            content: "rounded-lg border border-default bg-panel ring-0",
            item: "rounded-md text-sm",
            label: "mono-label",
            separator: "bg-border",
          },
        },
        contextMenu: {
          slots: {
            content: "rounded-lg border border-default bg-panel ring-0",
            item: "rounded-md text-sm",
            label: "mono-label",
          },
        },

        /* ══ Navigation ════════════════════════════════════════════════════════
           Design segmented control: pill container, each trigger centred with
           9px/8px padding, 8px radius, mono 10px at 0.06em tracking.

           `text-2xs` is the 10px step added to the scale in main.css; the
           canvas's 0.06em rounds to `tracking-wider` (0.05em).
           ═══════════════════════════════════════════════════════════════════ */

        tabs: {
          slots: {
            list: "rounded-lg bg-elevated border border-default p-1",
            trigger: "rounded-md font-mono text-2xs uppercase tracking-wider",
            indicator: "rounded-md",
          },
        },
        navigationMenu: {
          slots: {
            link: "rounded-lg text-sm font-medium",
          },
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
