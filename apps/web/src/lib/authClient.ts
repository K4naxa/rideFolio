import { useQueryClient } from "@tanstack/vue-query";
import { createAuthClient } from "better-auth/vue";
import { adminClient } from "better-auth/client/plugins";
import { emailOTPClient } from "better-auth/client/plugins";
import { computed } from "vue";
import { useRouter } from "vue-router";
import { clearSwCaches } from "@/lib/composables/usePwa";

export const authClient = createAuthClient({
  plugins: [emailOTPClient(), adminClient()],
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
        onSuccess: () => {
          router.push({ name: "Login" });
          queryClient.clear();
          clearSwCaches();
        },
      },
    });
  }

  return {
    session: session,
    isAuthenticated,
    isAdmin,

    signOut,
  };
}
