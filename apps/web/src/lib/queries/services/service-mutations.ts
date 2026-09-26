import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queries/queryKeys";
import type { ServiceBodyCreate } from "@repo/validation";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";

export function useServiceRecordCreate() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: async (data: ServiceBodyCreate) => {
      return await api.post("/services", data);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.timelines.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.services.parts.suggestions });
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.detailsForVehicle(variables.vehicleId) });
    },
    onError: (error) => {
      console.error("SERVICE CREATION API ERROR: ", error);
      toast.add({
        title: "Error creating service record",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
    },
  });
}

export function useServiceRecordUpdate() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: async (variables: { id: string; data: ServiceBodyCreate }) => {
      return await api.put(`/services/${variables.id}`, variables.data);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.timelines.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.services.parts.suggestions });
      queryClient.invalidateQueries({ queryKey: queryKeys.services.byId(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.detailsForVehicle(variables.data.vehicleId) });
    },
    onError: (error) => {
      console.error("SERVICE UPDATE API ERROR: ", error);
      toast.add({
        title: "Error updating service record",
      });
    },
  });
}

export function useServiceRecordDelete() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (variables: { serviceRecordId: string; vehicleId: string }) => {
      const response = await api.delete(`/services/${variables.serviceRecordId}`);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.timelines.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.services.byId(variables.serviceRecordId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.services.parts.suggestions });
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.detailsForVehicle(variables.vehicleId) });
      toast.add({
        title: "Service deleted successfully",
        color: "success",
      });
    },
    onError: (error) => {
      console.error("Service API: Delete Error ", error);
      toast.add({
        title: "Error deleting the service",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
    },
  });
}
