import { normalizePartName, type ServiceBodyCreate } from "@repo/validation";
import { toValue, watch, type MaybeRefOrGetter, type Ref } from "vue";
import type { useServicePartOptions } from "./useServicePartOptions";

export function useServiceRecordFormPartCleaner(
  parts: Ref<ServiceBodyCreate["parts"]>,
  vehicleType: MaybeRefOrGetter<string | undefined>,
  options: ReturnType<typeof useServicePartOptions>,
) {
  function clean(type: string) {
    const validPositions = new Set(options.availablePositions.value);

    parts.value = parts.value
      .filter((part) => {
        const known = options.partsByName.value.get(normalizePartName(part.rawPartName));
        // Unknown parts are user-created, keep them
        return !known || known.vehicleTypes.includes(type);
      })
      .map((part) =>
        part.positions?.length ? { ...part, positions: part.positions.filter((p) => validPositions.has(p)) } : part,
      );
  }

  watch([() => toValue(vehicleType), options.isReady], ([type, ready]) => {
    if (!type || !ready) return;
    clean(type);
  });

  return { clean };
}
