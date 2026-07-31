import { useRoute } from "vue-router";
import { computed } from "vue";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import { useVehicleOwnership } from "@/lib/composables/useVehicleOwnership";

/** The vehicle addressed by the current route, if any. */
export function useCurrentVehicle() {
  const route = useRoute();
  const { isOwnedByCurrentUser } = useVehicleOwnership();

  const currentVehicleId = computed(() => route.params.vehicleId as string | undefined);
  const { vehicle: currentVehicle } = useVehicleDisplay(currentVehicleId);

  const isOwner = computed(() => isOwnedByCurrentUser(currentVehicle.value));

  return { currentVehicleId, currentVehicle, isOwner };
}
