import { fetchApi } from "@/lib/api";
import { queryKeys } from "@/lib/queries/queryKeys";
import { type ServicePartSuggestion, type ServicePartCatalog, type ServiceRecordView } from "@repo/validation";
import { useQuery } from "@tanstack/vue-query";
import { computed, type MaybeRef, unref } from "vue";
import { handleEmpty } from "../util";

export function useServiceRecord(serviceRecordId: MaybeRef<string | undefined>) {
  return useQuery({
    queryKey: computed(() => queryKeys.services.byId(handleEmpty(serviceRecordId))),
    queryFn: async () => await fetchApi<ServiceRecordView>(`/services/${unref(serviceRecordId)}`),
    enabled: computed(() => !!unref(serviceRecordId)),
    staleTime: 1000 * 60 * 5,
  });
}
export function useServicePartCatalog() {
  return useQuery({
    queryKey: queryKeys.services.parts.catalog,
    queryFn: async () => {
      return await fetchApi<ServicePartCatalog>(`/services/parts/catalog`);
    },
    staleTime: 1000 * 60 * 60, // 60 minutes
  });
}

export function useServicePartSuggestions() {
  return useQuery({
    queryKey: queryKeys.services.parts.suggestions,
    queryFn: async () => {
      return await fetchApi<ServicePartSuggestion[]>(`/services/parts/suggestions`);
    },
    staleTime: 1000 * 60 * 60, // 60 minutes
  });
}
