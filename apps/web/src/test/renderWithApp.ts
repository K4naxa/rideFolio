import { render } from "vitest-browser-vue";
import { createTestingPinia } from "@pinia/testing";
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import { createMemoryHistory, createRouter } from "vue-router";
import { vi } from "vitest";
import { defineComponent, h, type Component } from "vue";
import { TooltipProvider } from "reka-ui";

type RenderOptions = Parameters<typeof render>[1];

/**
 * Renders a component with FRESH instances of the app's stateful plugins
 * (Pinia, Vue Query, Router) on every call — Pinia's testing guide insists on a
 * fresh store per test so state never leaks between them.
 *
 * Returns the render result augmented with `queryClient` and `router`, so a test can seed
 * query data (`queryClient.setQueryData(...)`) and let the REAL composables
 * resolve it — instead of mocking the composable itself.
 *
 * createTestingPinia auto-spies every store action, so you can assert that an
 * action fired (e.g. modalStore.onOpen) on the real store without mocking it.
 */
export function renderWithApp(component: Component, options: RenderOptions = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      // Named so the overlay module's `close()` fallback (`router.replace({ name: "Dashboard" })`)
      // resolves instead of rejecting when a test's memory history has nowhere to go back to.
      { path: "/", name: "Dashboard", component: { template: "<div />" } },
      { path: "/:pathMatch(.*)*", component: { template: "<div />" } },
    ],
  });

  const { global: globalOptions = {}, ...rest } = options ?? {};

  // UApp (mounted once, for real, at the app root) is what normally provides this
  // context — it's what makes UTooltip work at all. Tests render a view in isolation,
  // never inside UApp, so anything using UTooltip (e.g. the tooltip-wrapped actions
  // in a form's header) would otherwise crash with "must be used within TooltipProvider".
  const withTooltipProvider = defineComponent({
    name: "RenderWithAppTooltipProvider",
    inheritAttrs: false,
    setup(_props, { attrs, slots }) {
      return () => h(TooltipProvider, { ignoreNonKeyboardFocus: true }, () => h(component, attrs, slots));
    },
  });

  const result = render(withTooltipProvider, {
    ...rest,
    global: {
      ...globalOptions,
      plugins: [
        createTestingPinia({ createSpy: vi.fn }),
        [VueQueryPlugin, { queryClient }],
        router,
        ...(globalOptions.plugins ?? []),
      ],
    },
  });

  // `router` comes back so a test can spy on `push` — the app navigates to
  // form routes now rather than opening a store-driven modal, and this router
  // only knows the catch-all.
  return Object.assign(result, { queryClient, router });
}
