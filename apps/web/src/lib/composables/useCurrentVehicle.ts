import { computed } from "vue";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import { useVehicleOwnership } from "@/lib/composables/useVehicleOwnership";
import { useRouteParam } from "@/lib/composables/useResponsiveFormNavigation.ts";

/**
 * The vehicle addressed by the current route, if any — or, while a form route
 * is open, the one addressed by the page it was opened from.
 */
export function useCurrentVehicle() {
  const { isOwnedByCurrentUser } = useVehicleOwnership();

  const currentVehicleId = useRouteParam("vehicleId");
  const { vehicle: currentVehicle } = useVehicleDisplay(currentVehicleId);

  const isOwner = computed(() => isOwnedByCurrentUser(currentVehicle.value));

  return { currentVehicleId, currentVehicle, isOwner };
}
