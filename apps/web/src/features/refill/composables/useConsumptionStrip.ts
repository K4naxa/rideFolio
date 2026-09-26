import { computed, type MaybeRefOrGetter, toValue } from "vue";
import { useVehicleRefillSeries } from "@/lib/queries/vehicles/vehicle-queries";
import {
  MIN_SAMPLE_FOR_BAND,
  buildRangeStrip,
  consumptionValues,
  type RangeStripModel,
} from "@/features/refill/lib/consumption-stats";

/**
 * `ready` carries a model; the rest are placeholder states, and each one wants
 * different wording — "still loading" and "you need three more refills" are not
 * the same message to a driver.
 */
export type ConsumptionStripStatus = "ready" | "loading" | "insufficient" | "unavailable";

/** The states the placeholder speaks for — every status except a drawable one. */
export type ConsumptionStripPlaceholderStatus = Exclude<ConsumptionStripStatus, "ready">;

/**
 * One refill's consumption placed against its vehicle's own distribution.
 *
 * Glue only: `useVehicleRefillSeries` supplies the lifetime history (shared
 * cache entry, so this is usually free when the viewer arrived from the vehicle
 * page) and `buildRangeStrip` does the statistics.
 *
 * Returns a `status` alongside the model rather than just a nullable model,
 * because the card has to explain the absence rather than render a gap.
 */
export function useConsumptionStrip(
  vehicleId: MaybeRefOrGetter<string | undefined>,
  currentValue: MaybeRefOrGetter<number | null | undefined>,
) {
  // useVehicleRefillSeries takes a MaybeRef, so a getter has to be wrapped.
  const id = computed(() => toValue(vehicleId));
  const { data: series, isLoading, isError } = useVehicleRefillSeries(id);

  const values = computed<number[] | null>(() =>
    series.value
      ? consumptionValues(series.value.points, series.value.units.consumptionUnitCode)
      : null,
  );

  const model = computed<RangeStripModel | null>(() => {
    const current = toValue(currentValue);
    if (values.value == null || current == null) return null;

    return buildRangeStrip(values.value, current);
  });

  const status = computed<ConsumptionStripStatus>(() => {
    if (model.value) return "ready";
    if (isLoading.value) return "loading";
    // No series, a failed request, or a refill with no consumption of its own —
    // nothing to count towards a threshold, so this is not "keep logging".
    if (isError.value || values.value == null || toValue(currentValue) == null) {
      return "unavailable";
    }
    return "insufficient";
  });

  /**
   * The status to hand the placeholder, or null when the strip itself renders.
   * Null-when-ready so a `v-if` on it narrows the type in the template, instead
   * of the caller having to map an impossible "ready" case onto something else.
   */
  const placeholderStatus = computed<ConsumptionStripPlaceholderStatus | null>(() =>
    status.value === "ready" ? null : status.value,
  );

  /** How many refills the statistics would draw from today. */
  const sampleCount = computed(() => values.value?.length ?? 0);

  /** Refills still to log before a band can be drawn. Zero once `ready`. */
  const refillsNeeded = computed(() => Math.max(MIN_SAMPLE_FOR_BAND - sampleCount.value, 0));

  return { model, status, placeholderStatus, sampleCount, refillsNeeded };
}
