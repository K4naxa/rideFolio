import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queries/queryKeys";
import { type CreateVehicleSchemaType } from "@repo/validation";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue-sonner";

export function useVehicleCreate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateVehicleSchemaType) => {
      const response = await api.postForm<{ newVehicleId: string }>("/vehicles", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.entitlements });
    },
    onError: (error) => {
      toast.error("Error creating the Vehicle");
      console.error("Create vehicle error:", error);
    },
  });
}

export function useVehicleUpdate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["updateVehicle"],
    mutationFn: async ({ vehicleId, data }: { vehicleId: string; data: CreateVehicleSchemaType }) => {
      const response = await api.putForm(`/vehicles/${vehicleId}`, data);
      return response.data;
    },
    onError: (error) => {
      toast.error("Error updating the Vehicle");
      console.error("Update vehicle error:", error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.all });
    },
  });
}

export function useVehicleDelete() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vehicleId: string) => {
      const response = await api.delete(`/vehicles/${vehicleId}`);
      return response.data;
    },
    onSuccess: () => {
      toast.success("Vehicle deleted successfully");
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.entitlements });
    },
    onError: (error) => {
      toast.error("Failed to delete vehicle");
      console.error("Delete vehicle error:", error);
    },
  });
}
