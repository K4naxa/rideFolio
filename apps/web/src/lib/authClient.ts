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
