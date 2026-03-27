import { api, toFormData } from "@/lib/api";
import type { CreateFeedbackSchemaType } from "@repo/validation";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue-sonner";
import { addNetworkDelay } from "@/lib/utils.ts";

export function useFeedbackCreate() {
  return useMutation({
    mutationKey: ["create-feedback"],
    mutationFn: async (data: CreateFeedbackSchemaType) => {
      await addNetworkDelay(500);
      const response = await api.post("/feedback", toFormData(data));
      return response.data;
    },
    onError: (error) => {
      console.error("Feedback API: Create Error ", error);
      toast.error("Failed to send feedback. Please try again.");
    },
  });
}

export function useFeedbackDelete() {
  const queryClient = useQueryClient();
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
      toast.error("Failed to delete feedback. Please try again.");
    },
  });
}
