import { useUserEntitlementsQuery, useUserQuery } from "@/lib/queries/user/user-queries";
import { useVehiclesAll } from "@/lib/queries/vehicles/vehicle-queries";
import { getCurrencySymbol, getVolumeUnit, type TBasicProfile } from "@repo/validation";
import { computed } from "vue";

export function useCurrentUser() {
  const { data: user, isLoading: isLoadingUser } = useUserQuery();
  const { data: entitlements, isLoading: isLoadingEntitlements } = useUserEntitlementsQuery();
  const { data: vehicles } = useVehiclesAll();

  const preferences = computed<TBasicProfile["preferences"] | undefined>(
    () => user.value?.preferences,
  );
  const currencySymbol = computed(() =>
    preferences.value ? getCurrencySymbol(preferences.value.currency) : undefined,
  );
  const preferredVolumeUnit = computed(() => getVolumeUnit(preferences.value?.volumeUnit));

  const usersOwnVehicles = computed(() => vehicles.value?.filter((v) => v.isOwnerUser) || []);
  const ownVehiclesCount = computed(() => usersOwnVehicles.value?.length || 0);

  const sharedVehicles = computed(() => vehicles.value?.filter((v) => !v.isOwnerUser) || []);
  const sharedVehiclesCount = computed(() => sharedVehicles.value.length || 0);

  const canCreateVehicle = computed(() => {
    if (!entitlements.value) return false;

    // Always true for unlimited
    if (entitlements.value.maxVehicles === -1) return true;
    return entitlements.value.usedVehicles < entitlements.value.maxVehicles;
  });

  return {
    user,
    isLoadingUser,
    preferences,
    currencySymbol,
    preferredVolumeUnit,

    usersOwnVehicles,
    ownVehiclesCount,

    sharedVehicles,
    sharedVehiclesCount,

    // Limits
    canCreateVehicle,
    entitlements,
    isLoadingEntitlements,
  };
}
