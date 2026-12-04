import { computed } from "vue";
import { authClient } from "@/lib/authClient";

/**
 * The legal pages are reachable signed in (settings, footer) and signed out
 * (sign-in and register forms), so the way back depends on which.
 */
export function useLegalBackLink() {
  const session = authClient.useSession();
  return computed(() =>
    session.value?.data ? { to: "/dashboard", label: "Back to RideFolio" } : { to: "/login", label: "Back to sign in" },
  );
}
