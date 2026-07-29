import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries";
import { computed } from "vue";

/** Splits the accessible-vehicles list by whether the current user owns them. */
export function useVehicleAccess() {
  const { data: vehicles } = useVehicles();

  const ownedVehicles = computed(() => vehicles.value?.filter((v) => v.isOwnerUser) ?? []);
  const sharedVehicles = computed(() => vehicles.value?.filter((v) => !v.isOwnerUser) ?? []);

  return {
    ownedVehicles,
    sharedVehicles,
    ownedVehiclesCount: computed(() => ownedVehicles.value.length),
    sharedVehiclesCount: computed(() => sharedVehicles.value.length),
  };
}
