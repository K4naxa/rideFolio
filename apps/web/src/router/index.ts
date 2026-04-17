import { authClient } from "@/lib/authClient";
import { createRouter, createWebHistory } from "vue-router";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/login",
      name: "Login",
      component: () => import("@/views/Login-Register/LoginView.vue"),
      meta: { guestOnly: true },
    },
    {
      path: "/register",
      name: "Register",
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
      redirect: { name: "onboarding-preferences" },
      meta: { requiresAuth: true },
      children: [
        {
          path: "preferences",
          name: "onboarding-preferences",
          component: () => import("@/views/Onboarding/OnboardingPreferencesView.vue"),
        },
        {
          path: "add-vehicle",
          name: "onboarding-add-vehicle",
          component: () => import("@/views/Onboarding/OnboardingAddVehicleView.vue"),
        },
      ],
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
          meta: { requiresAuth: true },
        },
        {
          path: "/notes",
          name: "Notes",
          component: () => import("@/views/Notes/NotesView.vue"),
          meta: { requiresAuth: true },
        },
        {
          path: "/todos",
          name: "To-Dos",
          component: () => import("@/views/Todos/TodosView.vue"),
          meta: { requiresAuth: true },
        },
        {
          path: "/timeline",
          name: "Timeline",
          component: () => import("@/views/timeline/TimelineView.vue"),
          meta: { requiresAuth: true },
        },
        {
          path: "/vehicles/:vehicleId",
          name: "Vehicle Layout",
          meta: { requiresAuth: true },
          component: () => import("@/Layouts/VehicleLayout/VehicleLayout.vue"),
          children: [
            {
              path: "",
              name: "Overview",
              meta: { requiresAuth: true },
              component: () => import("@/views/VehiclePage/vehicleOverview/VehicleOverview.vue"),
            },
            {
              path: "todos",
              name: "to-dos",
              meta: { requiresAuth: true },
              component: () => import("@/views/VehiclePage/VehicleTodos/VehicleTodosView.vue"),
            },
            {
              path: "shopping-list",
              name: "Shopping list",
              meta: { requiresAuth: true },
              component: () => import("@/views/VehiclePage/vehicleShopping/VehicleShoppingView.vue"),
            },
            {
              path: "notes",
              name: "Vehicle Notes",
              meta: { requiresAuth: true },
              component: () => import("@/views/VehiclePage/VehicleNotes/VehicleNotesView.vue"),
            },
          ],
        },
        {
          path: "/groups",
          name: "Groups",
          meta: { requiresAuth: true },
          children: [
            {
              path: ":groupId",
              name: "Group View",
              meta: { requiresAuth: true },
              component: () => import("@/views/Group/GroupView.vue"),
            },
          ],
        },
        {
          path: "/admin",
          name: "adminLayout",
          component: () => import("@/Layouts/AdminLayout.vue"),
          meta: { requiresAuth: true, adminOnly: true },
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
      if (to.name !== "onboarding-preferences" && !to.path.startsWith("/onboarding")) {
        return { name: "onboarding-preferences" };
      }
    }

    if (to.meta.guestOnly) {
      if (isAuthenticated) return { name: "Dashboard" };
    }

    if (to.meta.requiresAuth) {
      if (!isAuthenticated) return { name: "Login" };
    }

    if (to.meta.adminOnly) {
      if (!isAdmin) return { name: "Not Found" };
    }

    return true;
  } catch (e) {
    console.error("Error checking authentication status:", e);
    return { name: "Login" };
  }
});

export default router;
