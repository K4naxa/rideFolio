import { fetchApi } from "@/lib/api";
import { useAuth } from "@/lib/authClient";
import { useQuery } from "@tanstack/vue-query";
import { queryKeys } from "@/lib/queries/queryKeys.ts";

export function useUserGrantsQuery() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: [queryKeys.user.grants],
    queryFn: async () => await fetchApi<string[]>("/grants/my-grants"),
    staleTime: 1000 * 60 * 15,
    enabled: isAuthenticated,
  });
}
