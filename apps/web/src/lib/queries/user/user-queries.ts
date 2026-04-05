import { fetchApi } from "@/lib/api";
import { useAuth } from "@/lib/authClient";
import { type TBasicProfile, type UserEntitlements } from "@repo/validation";
import { useQuery } from "@tanstack/vue-query";
import { queryKeys } from "@/lib/queries/queryKeys.ts";

export function useUserQuery() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: [queryKeys.user.basicProfile],
    queryFn: async () => await fetchApi<TBasicProfile>("/users/me"),
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 20,
  });
}

export function useUserEntitlementsQuery() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: [queryKeys.user.entitlements],
    queryFn: async () => await fetchApi<UserEntitlements>("/entitlements/me"),
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 2,
  });
}
