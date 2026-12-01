import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import type { AdminFeedback, AdminFeedbackStatusInput } from "@repo/validation";
import { api, fetchApi } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";

const feedbackUrl = (id: string) => `/admin/feedback/${encodeURIComponent(id)}`;

export function useAdminFeedback() {
  return useQuery({
    queryKey: queryKeys.admin.feedback.all,
    queryFn: () => fetchApi<AdminFeedback[]>("/admin/feedback"),
    staleTime: 1000 * 30,
  });
}

/*
  Optimistic: triage moves on to the next report the moment you act, so the
  list has to show the new status straight away. A failed request puts the old
  list back.
*/
export function useAdminFeedbackStatus() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const key = queryKeys.admin.feedback.all;

  return useMutation({
    mutationFn: ({ id, status }: AdminFeedbackStatusInput & { id: string }) => api.patch(feedbackUrl(id), { status }),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<AdminFeedback[]>(key);
      queryClient.setQueryData<AdminFeedback[]>(key, (list) => list?.map((f) => (f.id === id ? { ...f, status } : f)));
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      toast.add({ title: "Couldn't update the report", description: "Try again in a moment.", color: "error" });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export function useAdminFeedbackDelete() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(feedbackUrl(id)),
    // Not awaited, so the view can leave before the refetch drops the report from the list.
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.admin.feedback.all }),
  });
}
