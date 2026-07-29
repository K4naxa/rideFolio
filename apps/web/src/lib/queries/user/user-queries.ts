import { fetchApi } from "@/lib/api";
import { useAuth } from "@/lib/authClient";
import { type TBasicProfile, type TUserStats, type UserEntitlements } from "@repo/validation";
import { useQuery } from "@tanstack/vue-query";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { computed, type MaybeRefOrGetter, toValue } from "vue";

export function useUser() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.user.basicProfile,
    queryFn: async () => await fetchApi<TBasicProfile>("/users/me"),
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 60,
  });
}

/**
 * Cache identity + fetcher for profile counters, split out so prefetching and
 * cache seeding don't have to go through the composable. Auth and open-state
 * gating belong to the caller.
 *
 * Not built with TanStack's `queryOptions()` helper: in vue-query 5.101 the
 * object it returns carries a branded query key that fails to typecheck the
 * moment you spread it to override a field, which is exactly what the `enabled`
 * gating below needs.
 */
export const userStatsQueryOptions = () => ({
  queryKey: queryKeys.user.stats,
  queryFn: async () => await fetchApi<TUserStats>("/users/me/stats"),
  staleTime: 1000 * 60,
});

/**
 * Profile counters. Gated on `enabled` because the only consumer is a drawer that
 * stays mounted behind its trigger — refetchOnMount never fires, so the open state
 * is what tells us the numbers are actually being looked at.
 */
export function useUserStats(enabled: MaybeRefOrGetter<boolean> = true) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    ...userStatsQueryOptions(),
    enabled: computed(() => isAuthenticated.value && toValue(enabled)),
  });
}

/** Cache identity + fetcher for plan limits. Consumed by `useEntitlements`. */
export const entitlementsQueryOptions = () => ({
  queryKey: queryKeys.user.entitlements,
  queryFn: async () => await fetchApi<UserEntitlements>("/entitlements/me"),
  staleTime: 1000 * 60 * 2,
});
