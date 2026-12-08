import { fetchApi } from "@/lib/api";
import { useAuth } from "@/lib/authClient";
import { type UserProfile, type UserEntitlements } from "@repo/validation";
import { useQuery } from "@tanstack/vue-query";
import { queryKeys } from "@/lib/queries/queryKeys.ts";

export function useUser() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.user.basicProfile,
    queryFn: async () => await fetchApi<UserProfile>("/users/me"),
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 60,
  });
}

/** Cache identity + fetcher for plan limits. Consumed by `useEntitlements`. */
export const entitlementsQueryOptions = () => ({
  queryKey: queryKeys.user.entitlements,
  queryFn: async () => await fetchApi<UserEntitlements>("/entitlements/me"),
  staleTime: 1000 * 60 * 2,
});
