import { useRoute } from "vue-router";
import { computed } from "vue";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";

/** The vehicle addressed by the current route, if any. */
export function useCurrentVehicle() {
  const route = useRoute();

  const currentVehicleId = computed(() => route.params.vehicleId as string | undefined);
  const { vehicle: currentVehicle } = useVehicleDisplay(currentVehicleId);

  const isOwner = computed(() => currentVehicle.value?.isOwnerUser ?? false);

  return { currentVehicleId, currentVehicle, isOwner };
}
