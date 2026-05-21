import { api } from "@/lib/api";
import type { CreateFeedbackSchemaType } from "@repo/validation";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import { addNetworkDelay } from "@/lib/utils.ts";

export function useFeedbackCreate() {
  const toast = useToast();
  return useMutation({
    mutationKey: ["create-feedback"],
    mutationFn: async (data: CreateFeedbackSchemaType) => {
      await addNetworkDelay(500);
      const response = await api.postForm("/feedback", data);
      return response.data;
    },
    onError: (error) => {
      console.error("Feedback API: Create Error ", error);
      toast.add({
        title: "Failed to send feedback",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
    },
  });
}

export function useFeedbackDelete() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationKey: ["delete-feedback"],
    mutationFn: async (id: string) => {
      const response = await api.delete(`/feedback/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feedback"] });
    },
    onError: (error) => {
      console.error("Feedback API: Delete Error ", error);
      toast.add({
        title: "Failed to delete feedback",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
    },
  });
}
