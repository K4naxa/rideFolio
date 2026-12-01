import { defineComponent, h, type App } from "vue";
import { RouterView } from "vue-router";
import { renderWithApp } from "@/test/renderWithApp.ts";
import AdminUsersView from "@/features/admin-users/views/AdminUsersView.vue";
import AdminUserDetailView from "@/features/admin-users/views/AdminUserDetailView.vue";

// The same nesting adminSections.ts registers: the detail is a child of the list,
// rendered by the list's own <RouterView> (the desktop rail, or the whole page on phones).
const adminUsersRoutes = {
  install(app: App) {
    app.config.globalProperties.$router.addRoute({
      path: "/admin/users",
      name: "admin-users",
      component: AdminUsersView,
      children: [{ path: ":userId", name: "admin-user", component: AdminUserDetailView }],
    });
  },
};

const Root = defineComponent({ name: "AdminUsersTestRoot", render: () => h(RouterView) });

/**
 * Mounts the admin users routes and navigates to `path`, like landing on it in the app.
 * `router` comes back on its own: the render result is thenable, so awaiting it
 * from an async function would drop anything attached to it.
 */
export async function renderAdminUsersAt(path: string) {
  const screen = renderWithApp(Root, { global: { plugins: [adminUsersRoutes] } });
  const { router } = screen;
  await router.push(path);
  return { screen, router };
}
