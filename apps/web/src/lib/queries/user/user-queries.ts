import { fetchApi } from "@/lib/api";
import { useAuth } from "@/lib/authClient";
import { type TBasicProfile, type TUserStats, type UserEntitlements } from "@repo/validation";
import { useQuery } from "@tanstack/vue-query";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { computed, type MaybeRefOrGetter, toValue } from "vue";

export function useUserQuery() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.user.basicProfile,
    queryFn: async () => await fetchApi<TBasicProfile>("/users/me"),
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 60,
  });
}

/**
 * Profile counters. Gated on `enabled` because the only consumer is a drawer that
 * stays mounted behind its trigger — refetchOnMount never fires, so the open state
 * is what tells us the numbers are actually being looked at.
 */
export function useUserStatsQuery(enabled: MaybeRefOrGetter<boolean> = true) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.user.stats,
    queryFn: async () => await fetchApi<TUserStats>("/users/me/stats"),
    enabled: computed(() => isAuthenticated.value && toValue(enabled)),
    staleTime: 1000 * 60,
  });
}

export function useUserEntitlementsQuery() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.user.entitlements,
    queryFn: async () => await fetchApi<UserEntitlements>("/entitlements/me"),
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 2,
  });
}
