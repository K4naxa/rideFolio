import { useUserEntitlements } from "@/lib/queries/user/user-queries";
import { computed } from "vue";

/** Plan limits for the current user, and what they permit right now. */
export function useEntitlements() {
  const { data: entitlements, isLoading } = useUserEntitlements();

  const canCreateVehicle = computed(() => {
    if (!entitlements.value) return false;

    // Always true for unlimited
    if (entitlements.value.maxVehicles === -1) return true;
    return entitlements.value.usedVehicles < entitlements.value.maxVehicles;
  });

  return { entitlements, canCreateVehicle, isLoading };
}
