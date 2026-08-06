import { ref, type Ref } from "vue";
import { watchDebounced } from "@vueuse/core";

export interface Searchable {
  search?: string | undefined;
}

export function useSearch<T extends Searchable>(
  filters: Ref<T>,
  options?: {
    debounceDuration?: number;
  },
) {
  const searchInput = ref("");
  watchDebounced(
    searchInput,
    (value) => {
      const next = value.trim() || undefined;
      if (next === filters.value.search) return;
      filters.value = { ...filters.value, search: next };
    },
    { debounce: options?.debounceDuration ?? 300 },
  );

  return {
    searchInput,
  };
}
