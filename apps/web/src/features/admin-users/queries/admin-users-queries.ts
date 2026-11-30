import { computed, type MaybeRefOrGetter, toValue } from "vue";
import { keepPreviousData, useQuery } from "@tanstack/vue-query";
import type { AdminUserList, AdminUserListQuery } from "@repo/validation";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { fetchApi } from "@/lib/api.ts";

/** The params are the query key, so every filter, sort and page is its own cache entry. */
export function useAdminUsers(params: MaybeRefOrGetter<AdminUserListQuery>) {
  return useQuery({
    queryKey: computed(() => queryKeys.admin.users.list(toValue(params))),
    queryFn: () => fetchApi<AdminUserList>("/admin/users", { params: toValue(params) }),
    // Keeps the current page on screen while the next one loads.
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
  });
}
