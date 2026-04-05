import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";

export function useRedeemCodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["redemption-code", "send"],
    mutationFn: async (code: string) => api.post(`/grants/redemption-code/${code}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKeys.user.grants] });
      queryClient.invalidateQueries({ queryKey: [queryKeys.user.entitlements] });
    },
  });
}
