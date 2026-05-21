import { api } from "@/lib/api";
import type { Quicklink, QuicklinkSchemaType } from "@repo/validation";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";

export function useQuicklinkCreate() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (data: QuicklinkSchemaType) => {
      const response = await api.post("/quicklinks", data);
      return response.data;
    },
    onSuccess: (newLink) => {
      queryClient.setQueryData(["quicklinks"], (old: QuicklinkSchemaType[] | undefined) => {
        if (!old) return undefined;
        return [newLink, ...old];
      });
    },
    onError: (error) => {
      console.error("Quicklink API: Creation Error  ", error);
      toast.add({
        title: "Error creating the Quicklink",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
    },
  });
}

export function useQuicklinkDelete() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/quicklinks/${id}`);
    },
    onSuccess: (_, id) => {
      queryClient.setQueryData(["quicklinks"], (old: Quicklink[] | undefined) => {
        if (!old) return undefined;
        return old.filter((link) => link.id !== id);
      });
    },
    onError: (error) => {
      console.error("Quicklink API: Deletion Error  ", error);
      toast.add({
        title: "Error deleting the Quicklink",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
    },
  });
}
