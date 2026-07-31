import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries";
import { useUser } from "@/lib/queries/user/user-queries";
import { computed } from "vue";

/** Splits the vehicles list by whether the current user owns them. */
export function useVehicleAccess() {
  const { data: vehicles } = useVehicles();
  const { data: user } = useUser();

  // Until the current user resolves there is no answer to "do I own this", so
  // both lists stay empty rather than defaulting everything into "shared".
  const partitioned = computed(() => {
    const userId = user.value?.id;
    if (!userId || !vehicles.value) return { owned: [], shared: [] };

    return {
      owned: vehicles.value.filter((v) => v.owner.id === userId),
      shared: vehicles.value.filter((v) => v.owner.id !== userId),
    };
  });

  const ownedVehicles = computed(() => partitioned.value.owned);
  const sharedVehicles = computed(() => partitioned.value.shared);

  return {
    ownedVehicles,
    sharedVehicles,
    ownedVehiclesCount: computed(() => ownedVehicles.value.length),
    sharedVehiclesCount: computed(() => sharedVehicles.value.length),
  };
}
