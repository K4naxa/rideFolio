import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queries/queryKeys";
import type { MaintenanceInput } from "@repo/validation";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";

export function useMaintenanceCreate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: MaintenanceInput) => {
      return await api.post("/logs/maintenance", data);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.timelines.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.heroStatCards(variables.vehicleId) });
    },
    onError: (error) => {
      console.error("MAINTENANCE CREATION API ERROR: ", error);
    },
  });
}

export function useMaintenanceDelete() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (variables: { maintenanceId: string; vehicleId: string }) => {
      const response = await api.delete(`/logs/maintenance/${variables.maintenanceId}`);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.timelines.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.heroStatCards(variables.vehicleId) });
      toast.add({
        title: "Maintenance deleted successfully",
        color: "success",
      });
    },
    onError: (error) => {
      console.error("Maintenance API: Delete Error ", error);
      toast.add({
        title: "Error deleting the maintenance",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
    },
  });
}
