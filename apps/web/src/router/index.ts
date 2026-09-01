import { authClient } from "@/lib/authClient";
import { createRouter, createWebHistory } from "vue-router";
import { installNavigationTransition } from "@/lib/composables/useResponsiveFormNavigation.ts";
import RefillFormView from "@/views/Refill/RefillFormView.vue";

/**
 * META KEYS:
 * guestOnly: navigation possible for guests only, if authenticated user tries to access: redirect to dashboard
 * requiresAuth: navigation requires authentication
 * isForm: route is rendered as modal on desktop and as a fullscreen page navigation for mobile, mostly used for forms
 */

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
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
              meta: { isForm: true },
            },
            {
              path: ":id/edit",
              name: "RefillEdit",
              component: RefillFormView,
              props: true,
              meta: { isForm: true },
            },
          ],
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
        {
          path: "/admin",
          name: "adminLayout",
          component: () => import("@/Layouts/AdminLayout.vue"),
          meta: { adminOnly: true },
          children: [
            {
              path: "feedback",
              name: "admin-feedback",
              component: () => import("@/views/admin/feedback/FeedbackView.vue"),
            },
          ],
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

router.beforeEach(async (to) => {
  // OAuth popup callback must render without any redirect interference —
  // it posts a message to the opener and closes itself.
  if (to.meta.skipAuthGuard) return true;

  try {
    const sessionResult = await authClient.getSession();
    const isAuthenticated = sessionResult.data?.user !== undefined;
    const isAdmin = sessionResult.data?.user?.role === "admin";

    if (isAuthenticated && !sessionResult.data?.user.onboardingCompleted) {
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

installNavigationTransition(router);

export default router;
