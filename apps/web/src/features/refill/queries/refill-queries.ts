import { fetchApi } from "@/lib/api.ts";
import type { TRefillForClient } from "@repo/validation";
import { useQuery } from "@tanstack/vue-query";
import { computed, type MaybeRef, unref } from "vue";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { handleEmpty } from "@/lib/queries/util.ts";

export function useRefillByIdQuery(refillId: MaybeRef<string | undefined>) {
  return useQuery({
    queryKey: computed(() => queryKeys.refills.byId(handleEmpty(refillId))),
    queryFn: async () => await fetchApi<TRefillForClient>(`/refills/${unref(refillId)}`),
    enabled: computed(() => !!unref(refillId)),
    staleTime: 1000 * 60 * 5,
  });
}
