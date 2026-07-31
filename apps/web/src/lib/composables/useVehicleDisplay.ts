import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries.ts";
import type { Vehicle } from "@repo/validation";
import { computed, type MaybeRefOrGetter, toValue } from "vue";

const findVehicle = (vehicles: Vehicle[] | undefined, id: string | undefined) =>
  id ? vehicles?.find((v) => v.id === id) : undefined;

/**
 * Reactive projection of one vehicle out of the cached vehicles list, exposing
 * the fields templates actually bind to.
 */
export const useVehicleDisplay = (vehicleId: MaybeRefOrGetter<string | undefined>) => {
  const { data: vehicles } = useVehicles();

  const vehicle = computed(() => findVehicle(vehicles.value, toValue(vehicleId)));
  const url = computed(() => {
    const id = toValue(vehicleId);
    return id ? `/vehicles/${id}` : undefined;
  });

  const make = computed(() => vehicle.value?.make);
  const model = computed(() => vehicle.value?.model);
  const subtitle = computed(
    () => [make.value, model.value].filter(Boolean).join(" · ") || undefined,
  );

  return {
    vehicle,
    name: computed(() => vehicle.value?.name),
    type: computed(() => vehicle.value?.type.code),
    image: computed(() => vehicle.value?.image),
    make,
    model,
    subtitle,
    year: computed(() => vehicle.value?.year),
    vin: computed(() => vehicle.value?.vin),
    odometer: computed(() => vehicle.value?.odometerData.value),
    odometerUnit: computed(() => vehicle.value?.odometerData.unit),
    lastRefillOdometer: computed(() => vehicle.value?.odometerData.lastRefillValue),
    url,
  };
};

/**
 * Imperative sibling of `useVehicleDisplay`, for call sites that need to look a
 * vehicle up by id inside a `v-for` or an event handler, where calling a
 * composable per row isn't an option.
 */
export const useVehicleLookup = () => {
  const { data: vehicles } = useVehicles();
  const get = (vehicleId: string) => findVehicle(vehicles.value, vehicleId);

  return {
    getVehicle: get,
    getVehicleName: (vehicleId: string) => get(vehicleId)?.name,
    getVehicleType: (vehicleId: string) => get(vehicleId)?.type.code,
    getVehicleOdometer: (vehicleId: string) => get(vehicleId)?.odometerData.value,
    getVehicleOdometerUnit: (vehicleId: string) => get(vehicleId)?.odometerData.unit,
  };
};
