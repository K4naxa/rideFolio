import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/vue-query";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { fetchApi } from "@/lib/api.ts";
import type { TimelineFacets, TimelineQueryInput, TimelineResponse } from "@repo/validation";
import { toQueryString } from "@/lib/queries/util.ts";
import { computed, type Ref, unref } from "vue";

export function useTimeline(filters: Ref<TimelineQueryInput>) {
  return useInfiniteQuery({
    queryKey: computed(() => queryKeys.timelines.filtered(unref(filters))),
    queryFn: async ({ pageParam }) => {
      const qs = toQueryString({ ...unref(filters), cursor: pageParam });
      return await fetchApi<TimelineResponse>(`/timeline?${qs}`);
    },
    getNextPageParam: (lastPage) =>
      lastPage.nextCursor ? new Date(lastPage.nextCursor).toISOString() : undefined,
    initialPageParam: undefined as string | undefined,
    staleTime: 1000 * 60 * 3, // 3 minutes
  });
}

export function useTimelineFacets(filters: Ref<TimelineQueryInput>) {
  return useQuery({
    queryKey: computed(() => queryKeys.timelines.facets(unref(filters))),
    queryFn: () => fetchApi<TimelineFacets>(`/timeline/facets?${toQueryString(unref(filters))}`),
    staleTime: 1000 * 60 * 3,
    placeholderData: keepPreviousData,
  });
}
