import { fetchApi } from "@/lib/api";
import { useAuth } from "@/lib/authClient";
import { queryKeys } from "@/lib/queries/queryKeys";
import { handleEmpty } from "@/lib/queries/util";
import {
  type BasicVehicle,
  type ConsumptionChartFilterValues,
  type ConsumptionChartValue,
  type TAccessibleVehicle,
  type VehicleDetails,
  type VehicleType,
} from "@repo/validation";
import { useQuery } from "@tanstack/vue-query";
import { isAxiosError } from "axios";
import { computed, type MaybeRef, unref } from "vue";

export function useVehiclesAll() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ["vehicles"],
    queryFn: async () => await fetchApi<TAccessibleVehicle[]>("vehicles/accessible"),
    placeholderData: [],
    staleTime: 1000 * 60 * 30,
    enabled: isAuthenticated,
  });
}

export function useVehicleByIdQuery(vehicleId: MaybeRef<string | undefined>) {
  return useQuery({
    queryKey: computed(() => queryKeys.vehicles.byId(handleEmpty(vehicleId))),
    queryFn: async () => await fetchApi<BasicVehicle>(`vehicles/by-id/${unref(vehicleId)}`),
    enabled: computed(() => !!unref(vehicleId)),
    // A 404 means the vehicle is gone or unshared — retrying can't change that, and it would
    // keep VehicleLayout in a loading state for seconds before it can show the not-found view.
    retry: (failureCount, error) => !(isAxiosError(error) && error.response?.status === 404) && failureCount < 3,
  });
}

export function useVehicleTypes(options?: { enabled?: MaybeRef<boolean> }) {
  return useQuery({
    queryKey: ["vehicleTypes"],
    queryFn: async () => await fetchApi<VehicleType[]>("vehicles/types"),
    staleTime: 1000 * 60 * 60,
    enabled: options?.enabled ?? true,
    refetchOnMount: true,
  });
}

export function useVehicleDetailsQuery(vehicleId: MaybeRef<string | undefined>) {
  return useQuery({
    queryKey: computed(() => ["vehicles", "details-info", unref(vehicleId)]),
    queryFn: async () => await fetchApi<VehicleDetails>(`vehicles/details/${unref(vehicleId)}`),
    enabled: computed(() => !!unref(vehicleId)),
  });
}

export function useVehicleConsumptionChart(
  vehicleId: MaybeRef<string | undefined>,
  filter: MaybeRef<ConsumptionChartFilterValues>,
) {
  return useQuery({
    queryKey: computed(() => queryKeys.vehicles.consumptionChart(handleEmpty(vehicleId), unref(filter))),
    queryFn: async () => {
      return await fetchApi<ConsumptionChartValue[]>(`/refills/chart/${unref(vehicleId)}`, { params: unref(filter) });
    },
    enabled: computed(() => !!unref(vehicleId) && !!unref(filter)),
    placeholderData: (prev) => prev,
  });
}
