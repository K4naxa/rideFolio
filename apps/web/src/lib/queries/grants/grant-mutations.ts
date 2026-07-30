import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import type { UserGrant } from "@repo/validation";

export function useGrantRedeem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["redemption-code", "send"],
    mutationFn: async (code: string) =>
      api.post<UserGrant>(`/grants/redemption-code/${code}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.user.grants });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.entitlements });
    },
  });
}
