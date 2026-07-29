import { useUser } from "@/lib/queries/user/user-queries";
import { getCurrencySymbol, getVolumeUnit, type TBasicProfile } from "@repo/validation";
import { computed } from "vue";

/** Display-formatting preferences off the current user's profile. */
export function useUserPreferences() {
  const { data: user } = useUser();

  const preferences = computed<TBasicProfile["preferences"] | undefined>(
    () => user.value?.preferences,
  );
  const currencySymbol = computed(() =>
    preferences.value ? getCurrencySymbol(preferences.value.currency) : undefined,
  );
  const preferredVolumeUnit = computed(() => getVolumeUnit(preferences.value?.volumeUnit));

  return { preferences, currencySymbol, preferredVolumeUnit };
}
