import type { Component } from "vue";
import type { RouteRecordRaw, RouteRecordSingleView } from "vue-router";
import { AppIcons } from "@/assets/AppIcons.ts";

export interface AdminSection {
  /** Route name, and the key the layout looks the section up by. */
  name: string;
  /** Path under `/admin`. */
  path: string;
  label: string;
  /** Second line on the mobile panel. */
  description: string;
  icon: Component;
  component: RouteRecordSingleView["component"];
  /** Pages under the section, rendered by its `<RouterView>`; phones show them full screen. */
  children?: RouteRecordRaw[];
  meta?: RouteRecordRaw["meta"];
}

/*
  The one list behind the admin routes, the desktop tabs and the phone panel.
  The first section is where desktop lands, since desktop has no panel page.
*/
export const adminSections: AdminSection[] = [
  {
    name: "admin-users",
    path: "users",
    label: "Users",
    description: "Accounts, plans & activity",
    icon: AppIcons.users,
    component: () => import("@/features/admin-users/views/AdminUsersView.vue"),
    children: [
      {
        path: ":userId",
        name: "admin-user",
        meta: { title: "User details" },
        component: () => import("@/features/admin-users/views/AdminUserDetailView.vue"),
      },
    ],
  },
  {
    name: "admin-feedback",
    path: "feedback",
    label: "Feedback",
    description: "Bug reports & ideas from users",
    icon: AppIcons.feedback,
    component: () => import("@/features/admin-feedback/views/AdminFeedbackView.vue"),
    meta: { fullBleed: true },
    children: [
      {
        path: ":feedbackId",
        name: "admin-feedback-item",
        meta: { title: "Feedback" },
        component: () => import("@/features/admin-feedback/views/AdminFeedbackDetailView.vue"),
      },
    ],
  },
];

export const adminChildRoutes: RouteRecordRaw[] = adminSections.map(({ name, path, component, children, meta }) => ({
  name,
  path,
  component,
  children,
  meta,
}));
