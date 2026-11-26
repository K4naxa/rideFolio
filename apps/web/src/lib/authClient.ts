import { useQueryClient } from "@tanstack/vue-query";
import { createAuthClient } from "better-auth/vue";
import { adminClient, emailOTPClient, inferAdditionalFields } from "better-auth/client/plugins";
import { computed } from "vue";
import { useRouter } from "vue-router";
import { clearSwCaches } from "@/lib/composables/usePwa";

export const authClient = createAuthClient({
  plugins: [
    emailOTPClient(),
    adminClient(),
    inferAdditionalFields({
      user: {
        planId: { type: "string", required: false },
        onboardingCompleted: { type: "boolean", required: false },
      },
    }),
  ],
  fetchOptions: {
    /*
      Better Auth refreshes the `useSession()` store after sign-in, sign-out
      or `updateUser`, but only once the caller's own `onSuccess` has run, so
      a navigation there would meet the old session. Starting the refresh
      here, as the response arrives, marks the store as refreshing first, and
      the router guard waits for it to settle.
    */
    onResponse(context) {
      const path = new URL(context.request.url, window.location.origin).pathname;
      if (context.response.ok && context.request.method !== "GET" && !path.endsWith("/get-session")) {
        void authClient.$store.atoms.session.get().refetch();
      }
    },
  },
});

export function useAuth() {
  const router = useRouter();
  const session = authClient.useSession();
  const isAuthenticated = computed(() => !!session.value?.data);
  const isAdmin = computed(() => session.value?.data?.user?.role === "admin");

  const queryClient = useQueryClient();

  function signOut() {
    authClient.signOut({
      fetchOptions: {
        onSuccess: async () => {
          await router.push({ name: "login" });
          queryClient.clear();
          await clearSwCaches();
        },
      },
    });
  }

  async function setOnboardingCompleted() {
    await authClient.updateUser({
      onboardingCompleted: true,
    });
  }

  return {
    session: session,
    isAuthenticated,
    isAdmin,
    setOnboardingCompleted,

    signOut,
  };
}
