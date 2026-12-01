import { defineComponent, h, type App } from "vue";
import { RouterView } from "vue-router";
import { vi } from "vitest";
import type { AdminFeedback, FeedbackStatus } from "@repo/validation";
import { api } from "@/lib/api.ts";
import { renderWithApp } from "@/test/renderWithApp.ts";
import AdminFeedbackView from "@/features/admin-feedback/views/AdminFeedbackView.vue";
import AdminFeedbackDetailView from "@/features/admin-feedback/views/AdminFeedbackDetailView.vue";

type Reply<T> = T | Error | Promise<never>;

const respond = <T>(reply: Reply<T>) =>
  reply instanceof Promise ? reply : reply instanceof Error ? Promise.reject(reply) : Promise.resolve({ data: reply });

const idFrom = (url: string) => decodeURIComponent(/^\/admin\/feedback\/(.+)$/.exec(url)![1]!);

/*
  A small in-memory server behind the axios client: GET lists `reports`, PATCH
  and DELETE change them. Every mutation refetches the list when it settles, so
  a static GET stub would undo each change the test just made.

  `list` overrides the GET reply (an Error, or a never-settling promise to hold
  it pending). `patch` / `del` are the replies of the writes; the store only
  changes when they succeed.

  Browser-project (`.spec.ts`) only: it reaches for the axios client.
*/
export function mockAdminFeedbackApi(
  initial: AdminFeedback[],
  { list, patch, del }: { list?: Reply<AdminFeedback[]>; patch?: Reply<void>; del?: Reply<void> } = {},
) {
  const reports = [...initial];

  const get = vi.spyOn(api, "get").mockImplementation((url: string) => {
    if (url === "/admin/feedback") return respond(list ?? reports.map((r) => ({ ...r })));
    return Promise.resolve({ data: [] });
  });

  const patchSpy = vi.spyOn(api, "patch").mockImplementation((url: string, body?: unknown) => {
    if (patch !== undefined) return respond(patch);
    const report = reports.find((r) => r.id === idFrom(url));
    if (report) report.status = (body as { status: FeedbackStatus }).status;
    return Promise.resolve({ data: undefined });
  });

  const deleteSpy = vi.spyOn(api, "delete").mockImplementation((url: string) => {
    if (del !== undefined) return respond(del);
    const index = reports.findIndex((r) => r.id === idFrom(url));
    if (index >= 0) reports.splice(index, 1);
    return Promise.resolve({ data: undefined });
  });

  return { get, patch: patchSpy, delete: deleteSpy, reports };
}

// The same nesting adminSections.ts registers: the report is a child of the list,
// rendered by the list's own <RouterView> (the right pane, or the whole page on phones).
const adminFeedbackRoutes = {
  install(app: App) {
    const router = app.config.globalProperties.$router;
    router.addRoute({
      path: "/admin/feedback",
      name: "admin-feedback",
      component: AdminFeedbackView,
      children: [{ path: ":feedbackId", name: "admin-feedback-item", component: AdminFeedbackDetailView }],
    });
    // Where "Open user" leads; only its name has to resolve.
    router.addRoute({ path: "/admin/users/:userId", name: "admin-user", component: { render: () => null } });
  },
};

const Root = defineComponent({ name: "AdminFeedbackTestRoot", render: () => h(RouterView) });

/**
 * Mounts the admin feedback routes and navigates to `path`, like landing on it in the app.
 * `router` comes back on its own: the render result is thenable, so awaiting it
 * from an async function would drop anything attached to it.
 */
export async function renderAdminFeedbackAt(path: string) {
  const screen = renderWithApp(Root, { global: { plugins: [adminFeedbackRoutes] } });
  const { router } = screen;
  await router.push(path);
  return { screen, router };
}
