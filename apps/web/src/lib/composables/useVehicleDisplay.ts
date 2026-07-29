import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries.ts";
import type { TAccessibleVehicle } from "@repo/validation";
import { computed, type MaybeRefOrGetter, toValue } from "vue";

const findVehicle = (vehicles: TAccessibleVehicle[] | undefined, id: string | undefined) =>
  id ? vehicles?.find((v) => v.vehicleData.id === id) : undefined;

/**
 * Reactive projection of one vehicle out of the cached accessible-vehicles list.
 * Flattens `vehicleData` so templates bind to `name`/`odometer` rather than
 * reaching through two levels of nesting.
 */
export const useVehicleDisplay = (vehicleId: MaybeRefOrGetter<string | undefined>) => {
  const { data: vehicles } = useVehicles();

  const vehicle = computed(() => findVehicle(vehicles.value, toValue(vehicleId)));
  const url = computed(() => {
    const id = toValue(vehicleId);
    return id ? `/vehicles/${id}` : undefined;
  });

  const make = computed(() => vehicle.value?.vehicleData.make);
  const model = computed(() => vehicle.value?.vehicleData.model);
  const subtitle = computed(
    () => [make.value, model.value].filter(Boolean).join(" · ") || undefined,
  );

  return {
    vehicle,
    name: computed(() => vehicle.value?.vehicleData.name),
    type: computed(() => vehicle.value?.vehicleData.type.code),
    image: computed(() => vehicle.value?.vehicleData.image),
    make,
    model,
    subtitle,
    year: computed(() => vehicle.value?.vehicleData.year),
    vin: computed(() => vehicle.value?.vehicleData.vin),
    odometer: computed(() => vehicle.value?.vehicleData.odometerData.value),
    odometerUnit: computed(() => vehicle.value?.vehicleData.odometerData.unit),
    lastRefillOdometer: computed(() => vehicle.value?.vehicleData.odometerData.lastRefillValue),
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
    getVehicleName: (vehicleId: string) => get(vehicleId)?.vehicleData.name,
    getVehicleType: (vehicleId: string) => get(vehicleId)?.vehicleData.type.code,
    getVehicleOdometer: (vehicleId: string) => get(vehicleId)?.vehicleData.odometerData.value,
    getVehicleOdometerUnit: (vehicleId: string) => get(vehicleId)?.vehicleData.odometerData.unit,
  };
};
