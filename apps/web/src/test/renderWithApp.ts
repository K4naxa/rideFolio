import { render } from "vitest-browser-vue";
import { createTestingPinia } from "@pinia/testing";
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import { createMemoryHistory, createRouter } from "vue-router";
import { vi } from "vitest";
import type { Component } from "vue";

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
      // Named so `useResponsiveFormNavigation`'s `goBack` fallback (`router.replace({ name: "Dashboard" })`)
      // resolves instead of rejecting when a test's memory history has nowhere to go back to.
      { path: "/", name: "Dashboard", component: { template: "<div />" } },
      { path: "/:pathMatch(.*)*", component: { template: "<div />" } },
    ],
  });

  const { global: globalOptions = {}, ...rest } = options ?? {};

  const result = render(component, {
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
