import { watch } from "vue";
import { authClient } from "@/lib/authClient";
import { createRouter, createWebHistory } from "vue-router";
import { installOverlayRoutes } from "@/lib/overlay/overlayRoutes.ts";
import TodoFormView from "@/views/Todos/TodoFormView.vue";
import FeedbackFormView from "@/views/Feedback/FeedbackFormView.vue";
import VehicleFormView from "@/features/vehicles/views/VehicleFormView.vue";
import GroupFormView from "@/views/Group/GroupFormView.vue";
import GroupInviteFormView from "@/views/Group/GroupInviteFormView.vue";
import ServiceRecordFormView from "@/features/services/views/ServiceRecordFormView.vue";
import RefillFormView from "@/features/refill/views/RefillFormView.vue";
import NoteFormView from "@/features/notes/views/NoteFormView.vue";
import { settingsChildRoutes } from "@/features/settings/settingsSections.ts";
import { adminChildRoutes } from "@/features/admin/adminSections.ts";

// Every `meta` key is typed and documented in ./routeMeta.ts.

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),

  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return { ...savedPosition, behavior: "instant" };
    } else if (to.hash) {
      // Section links on the legal pages. `top` clears their sticky bars; vue-router
      // scrolls with window.scrollTo, which ignores CSS scroll-margin.
      return { el: to.hash, top: 88, behavior: to.path === from.path ? "smooth" : "instant" };
    } else {
      return { top: 0, behavior: "instant" };
    }
  },
  routes: [
    {
      path: "/login",
      name: "login",
      component: () => import("@/views/Login-Register/LoginView.vue"),
      meta: { guestOnly: true },
    },
    {
      path: "/register",
      name: "register",
      component: () => import("@/views/Login-Register/RegisterView.vue"),
      meta: { guestOnly: true },
    },
    {
      path: "/privacy",
      name: "Privacy Policy",
      component: () => import("@/views/Legal/PrivacyPolicyView.vue"),
    },
    {
      path: "/terms",
      name: "Terms of Service",
      component: () => import("@/views/Legal/TermsOfServiceView.vue"),
    },
    {
      path: "/forgot-password",
      name: "forgot-password",
      component: () => import("@/views/Login-Register/ForgotPasswordView.vue"),
    },
    {
      path: "/reset-password",
      name: "reset-password",
      component: () => import("@/views/Login-Register/ResetPasswordView.vue"),
    },

    {
      path: "/verify-email",
      name: "Verify Email",
      component: () => import("@/views/Login-Register/verifyEmailView.vue"),
      meta: { guestOnly: true },
    },
    {
      path: "/auth/link-callback",
      name: "OAuth Callback",
      component: () => import("@/views/Login-Register/OAuthCallbackView.vue"),
      meta: { skipAuthGuard: true },
    },
    {
      path: "/onboarding",
      name: "Onboarding",
      component: () => import("@/views/Onboarding/OnboardingView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/",
      component: () => import("@/Layouts/AuthLayout/AuthLayout.vue"),
      redirect: "/dashboard",
      meta: { requiresAuth: true },
      children: [
        {
          path: "/dashboard",
          name: "Dashboard",
          component: () => import("@/views/Dashboard/DashboardView.vue"),
        },
        {
          path: "/notes",
          name: "Notes",
          component: () => import("@/views/Notes/NotesView.vue"),
        },
        {
          path: "/todos",
          name: "To-Dos",
          component: () => import("@/views/Todos/TodosView.vue"),
        },
        {
          path: "/timeline",
          name: "Timeline",
          component: () => import("@/views/timeline/TimelineView.vue"),
        },
        // VEHICLE FORMS
        // Declared ahead of the `/vehicles/:vehicleId` layout for readability.
        // Matching does not depend on the order: vue-router ranks a static
        // segment above a dynamic one, so `/vehicles/new` cannot be swallowed
        // as a vehicle whose id is "new".
        {
          path: "/vehicles/new",
          name: "VehicleNew",
          component: VehicleFormView,
          meta: { presentation: "overlay" },
        },
        {
          path: "/vehicles/:id/edit",
          name: "VehicleEdit",
          component: VehicleFormView,
          props: true,
          meta: { presentation: "overlay" },
        },
        {
          path: "/vehicles/:vehicleId",
          name: "vehicle-layout",
          component: () => import("@/Layouts/VehicleLayout/VehicleLayout.vue"),
          children: [
            {
              path: "",
              name: "Overview",
              component: () => import("@/views/VehiclePage/vehicleOverview/VehicleOverview.vue"),
            },
            {
              path: "todos",
              name: "to-dos",
              component: () => import("@/views/VehiclePage/VehicleTodos/VehicleTodosView.vue"),
            },
            {
              path: "notes",
              name: "Vehicle Notes",
              component: () => import("@/views/VehiclePage/VehicleNotes/VehicleNotesView.vue"),
            },
          ],
        },

        // REFILL FORMS
        {
          path: "/refill",
          children: [
            {
              // The vehicle is an optional trailing segment: `/refill/new` opens
              // the form empty, `/refill/new/<id>` preselects that vehicle.
              path: "new/:vehicleId?",
              name: "RefillNew",
              component: RefillFormView,
              // An absent optional param arrives as "", which is not a vehicle.
              props: {},
              meta: { presentation: "overlay" },
            },
            {
              path: ":id/edit",
              name: "RefillEdit",
              component: RefillFormView,
              props: true,
              meta: { presentation: "overlay" },
            },
          ],
        },
        // NOTE FORMS
        // Declared flat rather than as children of a `/notes` group: `/notes`
        // is already a page, and a second record on that path only invites
        // questions about which one the matcher picks.
        {
          path: "/notes/new",
          name: "NoteNew",
          component: NoteFormView,
          meta: { presentation: "overlay" },
        },
        {
          path: "/notes/:id/edit",
          name: "NoteEdit",
          component: NoteFormView,
          props: true,
          meta: { presentation: "overlay" },
        },

        // TO-DO FORMS
        {
          path: "/todos/new",
          name: "TodoNew",
          component: TodoFormView,
          meta: { presentation: "overlay" },
        },
        {
          path: "/todos/:id/edit",
          name: "TodoEdit",
          component: TodoFormView,
          props: true,
          meta: { presentation: "overlay" },
        },

        {
          path: "/service/:id/edit",
          name: "ServiceEdit",
          component: ServiceRecordFormView,
          props: true,
          meta: { presentation: "overlay" },
        },
        {
          path: "/service/new",
          name: "ServiceNew",
          component: ServiceRecordFormView,
          meta: { presentation: "overlay" },
        },

        // SETTINGS
        // One overlay with a child route per section and per form; children
        // inherit the parent's `presentation`. They come from settingsSections.ts,
        // which also feeds the sidebar and the mobile index.
        {
          path: "/settings",
          name: "Settings",
          component: () => import("@/features/settings/views/SettingsView.vue"),
          meta: { presentation: "overlay" },
          children: settingsChildRoutes,
        },

        // FEEDBACK FORM
        // `/feedback/new`, not `/feedback` — `/admin/feedback` is the triage
        // list and the two should not read as the same thing.
        {
          path: "/feedback/new",
          name: "FeedbackNew",
          component: FeedbackFormView,
          meta: { presentation: "overlay" },
        },

        // GROUP FORMS
        // Siblings of the `/groups` group rather than children of it: its
        // `:groupId` child would otherwise read `/groups/new` as a group.
        // Static outranks dynamic, so it does not, but declaring them apart
        // keeps that from being something you have to know.
        {
          path: "/groups/new",
          name: "GroupNew",
          component: GroupFormView,
          meta: { presentation: "overlay" },
        },
        {
          path: "/groups/:id/edit",
          name: "GroupEdit",
          component: GroupFormView,
          props: true,
          meta: { presentation: "overlay" },
        },
        {
          // `groupId`, not `id`: the group page reads that param, and it keeps
          // resolving the group while the form is open over it.
          path: "/groups/:groupId/invite",
          name: "GroupInvite",
          component: GroupInviteFormView,
          props: true,
          meta: { presentation: "overlay" },
        },
        {
          path: "/groups",
          name: "Groups",
          children: [
            {
              path: ":groupId",
              name: "Group View",
              component: () => import("@/views/Group/GroupView.vue"),
            },
          ],
        },
        // ADMIN
        // The bare `/admin` is the phone panel; desktop skips it for the first
        // section (AdminPanelView.vue). Sections come from adminSections.ts.
        {
          path: "/admin",
          component: () => import("@/Layouts/AdminLayout.vue"),
          meta: { adminOnly: true, hideMobileBottomNav: true },
          children: [
            { path: "", name: "Admin", component: () => import("@/features/admin/views/AdminPanelView.vue") },
            ...adminChildRoutes,
          ],
        },
        // ADMIN USER FORMS
        // Overlays over a user's details. Declared flat like the other forms, so
        // they carry `adminOnly` themselves.
        {
          path: "/admin/users/:userId/gift",
          name: "admin-user-gift",
          component: () => import("@/features/admin-users/views/AdminUserGiftView.vue"),
          props: true,
          meta: { presentation: "overlay", adminOnly: true },
        },
        {
          path: "/admin/users/:userId/ban",
          name: "admin-user-ban",
          component: () => import("@/features/admin-users/views/AdminUserBanView.vue"),
          props: true,
          meta: { presentation: "overlay", adminOnly: true },
        },
      ],
    },
    {
      path: "/:pathMatch(.*)*",
      name: "Not Found",
      component: () => import("@/views/NotFoundView.vue"),
    },
  ],
});

/*
  The guard reads Better Auth's shared session store rather than calling
  `getSession()`, which asks the server every time and held up each page
  change by a round trip. Only a navigation that lands while the store is
  loading or refreshing waits for it.
*/
const sessionStore = authClient.useSession();
const isSessionSettled = () => !sessionStore.value.isPending && !sessionStore.value.isRefetching;

function settledSession() {
  if (isSessionSettled()) return Promise.resolve(sessionStore.value.data);
  return new Promise<typeof sessionStore.value.data>((resolve) => {
    const stop = watch(isSessionSettled, (settled) => {
      if (!settled) return;
      stop();
      resolve(sessionStore.value.data);
    });
  });
}

router.beforeEach(async (to) => {
  // OAuth popup callback must render without any redirect interference —
  // it posts a message to the opener and closes itself.
  if (to.meta.skipAuthGuard) return true;

  try {
    const session = await settledSession();
    const isAuthenticated = session?.user !== undefined;
    const isAdmin = session?.user?.role === "admin";

    if (isAuthenticated && !session?.user.onboardingCompleted) {
      if (to.name !== "Onboarding" && !to.path.startsWith("/onboarding")) {
        return { name: "Onboarding" };
      }
    }

    if (to.meta.guestOnly) {
      if (isAuthenticated) return { name: "Dashboard" };
    }

    if (to.meta.requiresAuth) {
      if (!isAuthenticated) return { name: "login" };
    }

    if (to.meta.adminOnly) {
      if (!isAdmin) return { name: "Not Found" };
    }

    return true;
  } catch (e) {
    console.error("Error checking authentication status:", e);
    return { name: "login" };
  }
});

installOverlayRoutes(router);

export default router;
