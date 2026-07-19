import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import type { RefillSchemaOutput, TAccessibleVehicle, TRefillForClient } from "@repo/validation";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";

export function useRefillCreate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["create-refill"],
    mutationFn: async (data: RefillSchemaOutput): Promise<TRefillForClient> => {
      const response = await api.post<TRefillForClient>("/refills", data);
      return response.data;
    },
    onSuccess(_, variables) {
      queryClient.invalidateQueries({ queryKey: queryKeys.timelines.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.detailsForVehicle(variables.vehicleId) });
      queryClient.setQueryData<TAccessibleVehicle[]>(queryKeys.vehicles.all, (old) => {
        if (!old) return old;
        return old.map((vehicle) => {
          if (vehicle.vehicleData.id !== variables.vehicleId) return vehicle;

          const newOdometer = variables.odometer as number | null;
          const currentOdometer = vehicle.vehicleData.odometerData?.value;
          const isLatestRefill = newOdometer != null && (currentOdometer == null || newOdometer >= currentOdometer);

          if (!isLatestRefill) return vehicle;

          return {
            ...vehicle,
            vehicleData: {
              ...vehicle.vehicleData,
              odometerData: {
                ...vehicle.vehicleData.odometerData,
                value: newOdometer,
                lastRefillValue: newOdometer,
              },
            },
          };
        });
      });

      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.consumptionCharts(variables.vehicleId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.timelines.all });
    },
  });
}

export function useRefillEdit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["edit-refill"],
    mutationFn: async (variables: { refillId: string | undefined; data: RefillSchemaOutput }) => {
      if (!variables.refillId) {
        throw new Error("Refill ID is required for editing");
      }
      const response = await api.put<TRefillForClient>(`/refills/${variables.refillId}`, variables.data);
      return response.data;
    },
    onSuccess: (updatedRefill) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.detailsForVehicle(updatedRefill.vehicleId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.consumptionCharts(updatedRefill.vehicleId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.timelines.all });

      // Replace old refill data with updated values
      queryClient.setQueryData(queryKeys.refills.byId(updatedRefill.id), updatedRefill);
    },
  });
}

export function useRefillDelete() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (refill: Pick<TRefillForClient, "id" | "vehicleId">) => {
      const response = await api.delete(`/refills/${refill.id}`);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.timelines.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.consumptionCharts(variables.vehicleId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.detailsForVehicle(variables.vehicleId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.all });
      queryClient.removeQueries({ queryKey: queryKeys.refills.byId(variables.id) });
      toast.add({
        title: "Refill deleted successfully",
        color: "success",
      });
    },
    onError: (error) => {
      console.error("Refill API: Delete Error ", error);
      toast.add({
        title: "Error deleting the refill",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
    },
  });
}
