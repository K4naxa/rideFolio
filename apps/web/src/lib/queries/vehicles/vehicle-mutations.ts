import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queries/queryKeys";
import { type VehicleCreateInput, type VehicleUpdateInput } from "@repo/validation";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";

export function useVehicleCreate() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (data: VehicleCreateInput) => {
      const response = await api.postForm<{ newVehicleId: string }>("/vehicles", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.entitlements });
    },
    onError: (error) => {
      toast.add({
        icon: AppIcons.error,
        title: "Error creating vehicle",
        description: "Something went wrong while creating the vehicle. Please try again later.",
        color: "error",
      });
      console.error("Create vehicle error:", error);
    },
  });
}

export function useVehicleUpdate() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationKey: ["updateVehicle"],
    mutationFn: async ({ vehicleId, data }: { vehicleId: string; data: VehicleUpdateInput }) => {
      // Only sent when set: the multipart body would otherwise carry a "false" on every save.
      const { removeImage, ...rest } = data;
      const response = await api.putForm(`/vehicles/${vehicleId}`, removeImage ? { ...rest, removeImage } : rest);
      return response.data;
    },
    onError: (error) => {
      toast.add({
        icon: AppIcons.error,
        title: "Error updating vehicle",
        description: "Something went wrong while updating the vehicle. Please try again later.",
        color: "error",
      });
      console.error("Update vehicle error:", error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.all });
    },
  });
}

export function useVehicleDelete() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (vehicleId: string) => {
      const response = await api.delete(`/vehicles/${vehicleId}`);
      return response.data;
    },
    onSuccess: () => {
      toast.add({
        title: "Vehicle deleted",
        description: "Your vehicle has been successfully deleted.",
        color: "success",
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.entitlements });
    },
    onError: (error) => {
      toast.add({
        icon: AppIcons.error,
        title: "Error deleting vehicle",
        description: "Something went wrong while deleting the vehicle. Please try again later.",
        color: "error",
      });
      console.error("Delete vehicle error:", error);
    },
  });
}
