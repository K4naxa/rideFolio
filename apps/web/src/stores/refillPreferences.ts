import { defineStore } from "pinia";

export type RefillMode = "odometer" | "trip";

export const useRefillPreferencesStore = defineStore("refillPreferences", {
  state: () => ({
    odometerInputMode: "odometer" as RefillMode,
  }),
  actions: {
    setOdometerInputMode(mode: RefillMode) {
      this.odometerInputMode = mode;
    },
  },
  persist: true,
});
