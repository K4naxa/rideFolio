import type { MaintenancePartInput, PartLocation } from "@repo/validation";
import type { Ref } from "vue";

export function useMaintenanceParts(parts: Ref<MaintenancePartInput[]>) {
  function patch(groupId: string, updater: (part: MaintenancePartInput) => MaintenancePartInput) {
    if (!parts.value) return;
    parts.value = parts.value.map((part) => (part.groupId === groupId ? updater(part) : part));
  }
  function add(part: MaintenancePartInput) {
    parts.value = [...parts.value, part];
  }

  function remove(groupId: string) {
    parts.value = parts.value.filter((part) => part.groupId !== groupId);
  }

  function toggleLocation(groupId: string, location: PartLocation) {
    patch(groupId, (p) => {
      const hasLocation = p.locations.some((l) => l.id == location.id);
      return {
        ...p,
        locations: hasLocation ? p.locations.filter((l) => l.id !== location.id) : [...p.locations, location],
      };
    });
  }

  function setLabel(groupId: string, label: string) {
    patch(groupId, (p) => ({ ...p, label: label }));
  }

  return {
    add,
    remove,
    toggleLocation,
    setLabel,
  };
}
