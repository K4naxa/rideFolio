import { fetchApi } from "@/lib/api";
import { useAuth } from "@/lib/authClient";
import { queryKeys } from "@/lib/queries/queryKeys";
import { handleEmpty } from "@/lib/queries/util";
import type { GroupDetails, GroupSummary } from "@repo/validation";
import { useQuery } from "@tanstack/vue-query";
import { computed, type MaybeRef, unref } from "vue";

/** All groups the user belongs to, list-tier (counts + member preview). */
export function useGroupSummaries() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.groups.all,
    queryFn: async () => fetchApi<GroupSummary[]>("groups"),
    // Carries derived counts, so it can't be cached as aggressively as a plain id/name list
    staleTime: 1000 * 60 * 5,
    enabled: isAuthenticated,
  });
}

export function useGroupDetails(groupId: MaybeRef<string | undefined>) {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: computed(() => queryKeys.groups.detail(handleEmpty(groupId))),
    queryFn: async () => await fetchApi<GroupDetails>(`groups/${unref(groupId)}`),
    enabled: computed(() => isAuthenticated.value && !!unref(groupId)),
  });
}
