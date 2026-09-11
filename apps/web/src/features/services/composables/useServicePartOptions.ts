import { useServicePartCatalog, useServicePartSuggestions } from "@/lib/queries/services/service-queries";
import type { ServicePartSuggestion } from "@repo/validation";
import { computed, toValue, type MaybeRefOrGetter } from "vue";

// useServicePartOptions.ts
export function useServicePartOptions(vehicleType: MaybeRefOrGetter<string | undefined>) {
  const { data: catalog } = useServicePartCatalog();
  const { data: suggestions } = useServicePartSuggestions();

  const isReady = computed(() => catalog.value !== undefined);

  // Suggestions take priority over catalog entries
  const partsByName = computed(() => {
    const map = new Map<string, ServicePartSuggestion>();
    for (const part of suggestions.value ?? []) map.set(part.normalizedName, part);
    for (const part of catalog.value?.parts ?? []) {
      if (!map.has(part.normalizedName)) map.set(part.normalizedName, part);
    }
    return map;
  });

  const availableParts = computed(() => {
    const type = toValue(vehicleType);
    if (!type) return [];
    return [...partsByName.value.values()].filter((part) => part.vehicleTypes.includes(type));
  });

  const availablePositions = computed(() => {
    const type = toValue(vehicleType);
    return type ? (catalog.value?.positionsByVehicleType[type] ?? []) : [];
  });

  return { isReady, partsByName, availableParts, availablePositions };
}
