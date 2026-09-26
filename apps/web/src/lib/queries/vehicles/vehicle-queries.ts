import { fetchApi, isResourceUnavailableError } from "@/lib/api";
import { useAuth } from "@/lib/authClient";
import { queryKeys } from "@/lib/queries/queryKeys";
import { handleEmpty } from "@/lib/queries/util";
import {
  type Vehicle,
  type RefillSeries,
  type VehicleDetails,
  type VehicleCategory,
} from "@repo/validation";
import { useQuery } from "@tanstack/vue-query";
import { computed, type MaybeRef, unref } from "vue";

export function useVehicles() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ["vehicles"],
    queryFn: async () => await fetchApi<Vehicle[]>("vehicles"),
    placeholderData: [],
    staleTime: 1000 * 60 * 30,
    enabled: isAuthenticated,
  });
}

export function useVehicle(vehicleId: MaybeRef<string | undefined>) {
  return useQuery({
    queryKey: computed(() => queryKeys.vehicles.byId(handleEmpty(vehicleId))),
    queryFn: async () => await fetchApi<Vehicle>(`vehicles/by-id/${unref(vehicleId)}`),
    enabled: computed(() => !!unref(vehicleId)),
    // A missing/unshared vehicle or a malformed id won't fix itself — retrying would only keep
    // VehicleLayout in a loading state for seconds before it can show the not-found view.
    retry: (failureCount, error) => !isResourceUnavailableError(error) && failureCount < 3,
  });
}

export function useVehicleTypes(options?: { enabled?: MaybeRef<boolean> }) {
  return useQuery({
    queryKey: queryKeys.vehicles.types,
    queryFn: async () => await fetchApi<VehicleCategory[]>("vehicles/types"),
    staleTime: 1000 * 60 * 60,
    enabled: options?.enabled ?? true,
    refetchOnMount: true,
  });
}

export function useVehicleDetails(vehicleId: MaybeRef<string | undefined>) {
  return useQuery({
    queryKey: computed(() => queryKeys.vehicles.detailsForVehicle(handleEmpty(vehicleId))),
    queryFn: async () => await fetchApi<VehicleDetails>(`vehicles/details/${unref(vehicleId)}`),
    enabled: computed(() => !!unref(vehicleId)),
  });
}

/**
 * The vehicle's whole refill history, in normalized units.
 *
 * Takes no range or bucket arguments on purpose: every consumption view shares
 * this one cache entry and derives its own shape from it, so switching ranges
 * is a recompute rather than a refetch. Invalidated by refill mutations.
 */
export function useVehicleRefillSeries(vehicleId: MaybeRef<string | undefined>) {
  return useQuery({
    queryKey: computed(() => queryKeys.vehicles.refillSeries(handleEmpty(vehicleId))),
    queryFn: async () => await fetchApi<RefillSeries>(`/refills/series/${unref(vehicleId)}`),
    enabled: computed(() => !!unref(vehicleId)),
    staleTime: 1000 * 60 * 5,
  });
}
