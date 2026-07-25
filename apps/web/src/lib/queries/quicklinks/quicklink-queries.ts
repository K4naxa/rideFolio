import { fetchApi } from "@/lib/api";
import { useAuth } from "@/lib/authClient";
import { useQuery } from "@tanstack/vue-query";
import { computed } from "vue";
import type { Quicklink } from "@repo/validation";

export function useQuicklinks() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ["quicklinks"],
    queryFn: async (): Promise<Quicklink[]> => await fetchApi<Quicklink[]>("quicklinks"),
    staleTime: 1000 * 60 * 5,
    enabled: computed(() => isAuthenticated.value),
  });
}
