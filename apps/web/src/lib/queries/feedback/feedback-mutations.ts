import { api, toFormData } from "@/lib/api";
import type { CreateFeedbackSchemaType } from "@repo/validation";
import { useMutation } from "@tanstack/vue-query";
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
