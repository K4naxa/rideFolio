import { fetchApi } from "@/lib/api";

import type { Feedback } from "@repo/validation";
import { useQuery } from "@tanstack/vue-query";

export function useFeedbackQueryAll() {
  return useQuery({
    queryKey: ["feedback", "all"],
    queryFn: async () => fetchApi<Feedback[]>("feedback/all"),
    staleTime: 1000 * 60 * 10,
  });
}
