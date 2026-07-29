import { useAuth } from "@/lib/authClient";
import { entitlementsQueryOptions } from "@/lib/queries/user/user-queries";
import { useQuery } from "@tanstack/vue-query";
import { computed } from "vue";

/** Plan limits for the current user, and what they permit right now. */
export function useEntitlements() {
  const { isAuthenticated } = useAuth();
  const { data: entitlements, isLoading } = useQuery({
    ...entitlementsQueryOptions(),
    enabled: isAuthenticated,
  });

  const canCreateVehicle = computed(() => {
    if (!entitlements.value) return false;

    // Always true for unlimited
    if (entitlements.value.maxVehicles === -1) return true;
    return entitlements.value.usedVehicles < entitlements.value.maxVehicles;
  });

  return { entitlements, canCreateVehicle, isLoading };
}
