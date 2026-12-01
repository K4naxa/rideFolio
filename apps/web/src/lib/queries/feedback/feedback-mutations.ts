import { api } from "@/lib/api";
import type { FeedbackInput } from "@repo/validation";
import { useMutation } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import { addNetworkDelay } from "@/lib/utils.ts";

export function useFeedbackCreate() {
  const toast = useToast();
  return useMutation({
    mutationKey: ["create-feedback"],
    mutationFn: async (data: FeedbackInput) => {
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
