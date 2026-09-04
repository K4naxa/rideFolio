import { useQuery } from "@tanstack/vue-query";
import { queryKeys } from "@/lib/queries/queryKeys";
import { fetchApi } from "@/lib/api";
import type { TimelineItem } from "@repo/validation";
import { computed } from "vue";

/**
 * The user's whole timeline in one request.
 *
 * Deliberately unfiltered and unpaginated: filtering, faceting and grouping are
 * all derived from this single cache entry on the client, so pressing a filter
 * pill is a recompute rather than a round trip — which is the difference
 * between instant and half a second on a slow mobile connection.
 */
export function useTimeline() {
  return useQuery<TimelineItem[]>({
    queryKey: computed(() => queryKeys.timelines.all),
    queryFn: async () => await fetchApi<TimelineItem[]>(`/timeline`),
    staleTime: 1000 * 60 * 5,
  });
}
