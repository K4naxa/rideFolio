<script setup lang="ts">
import ResponsiveSelect, { type ResponsiveSelectOption } from "@/components/forms/ResponsiveSelect.vue";
import DialogDescription from "@/components/ui/dialog/DialogDescription.vue";
import DialogHeader from "@/components/ui/dialog/DialogHeader.vue";
import DialogTitle from "@/components/ui/dialog/DialogTitle.vue";
import Label from "@/components/ui/label/Label.vue";

import { useCurrentUser } from "@/lib/composables/useCurrentUser";
import { useUserPreferenceUpdate } from "@/lib/queries/user/user-mutations";

import {
  consumptionUnits_distance,
  consumptionUnits_hour,
  CURRENCIES,
  getConsumptionUnitNamekey,
  getCurrencyName,
  getCurrencySymbol,
  getVolumeUnitNamekey,
  VOLUME_UNITS,
} from "@repo/validation";
import { computed } from "vue";
import SectionHeader from "@/components/ui/SectionHeader.vue";

const { currentUser } = useCurrentUser();

const { mutateAsync: updatePreference } = useUserPreferenceUpdate();

const volumeUnitsArray = computed<ResponsiveSelectOption<string>[]>(() =>
  Object.values(VOLUME_UNITS).map((unit) => ({
    value: unit.code,
    label: getVolumeUnitNamekey(unit.code),
  })),
);
const currencyOptionsArray = computed<ResponsiveSelectOption<string>[]>(() =>
  Object.values(CURRENCIES).map((currency) => ({
    value: currency.code,
    label: getCurrencyName(currency.code),
    symbol: getCurrencySymbol(currency.code),
  })),
);
const consumptionUnitsDistance = consumptionUnits_distance.map((unit) => {
  return {
    value: unit.code,
    label: getConsumptionUnitNamekey(unit.code),
  };
});

const consumptionUnitsHour = consumptionUnits_hour.map((unit) => {
  return {
    value: unit.code,
    label: getConsumptionUnitNamekey(unit.code),
  };
});
</script>

<template>
  <div class="flex flex-col">
    <DialogHeader class="sr-only">
      <DialogTitle>Preference settings</DialogTitle>
      <DialogDescription> Manage your preference settings such as units and theme. </DialogDescription>
    </DialogHeader>

    <div class="flex flex-col gap-10">
      <!--      Units -->
      <div class="flex flex-col gap-6">
        <SectionHeader>Units</SectionHeader>

        <div class="flex items-center justify-between gap-6">
          <div>
            <Label>Fuel volume unit</Label>
            <span class="text-muted-foreground text-sm"> Used in fuel logs and statistics </span>
          </div>
          <ResponsiveSelect
            :options="volumeUnitsArray"
            :modelValue="currentUser?.preferences.volumeUnit"
            placeholder="Select Volume unit"
            title="Volume Unit"
            description="Choose your preferred unit for volume measurements"
            triggerClass="w-40 md:w-50"
            @select="(value) => updatePreference({ key: 'volumeUnit', value })"
          />
        </div>

        <div class="flex items-center justify-between gap-6">
          <div>
            <Label>Distance odometer</Label>
            <span class="text-muted-foreground text-sm">Consumption unit for distance-based vehicles</span>
          </div>
          <ResponsiveSelect
            :options="consumptionUnitsDistance"
            :modelValue="currentUser?.preferences.consumptionUnitCode_distance"
            @select="(value) => updatePreference({ key: 'consumptionUnitCode_distance', value })"
            placeholder="Select Consumption Unit"
            title="Consumption Unit"
            triggerClass="w-40 md:w-50"
          />
        </div>
        <div class="flex items-center justify-between gap-6">
          <div>
            <Label>Hourly odometer</Label>
            <span class="text-muted-foreground text-sm">Consumption unit for hour-based vehicles</span>
          </div>
          <ResponsiveSelect
            :options="consumptionUnitsHour"
            :modelValue="currentUser?.preferences.consumptionUnitCode_hour"
            @select="(value) => updatePreference({ key: 'consumptionUnitCode_hour', value })"
            placeholder="Select Consumption Unit"
            title="Consumption Unit"
            triggerClass="w-40 md:w-50"
          />
        </div>
      </div>

      <div class="flex flex-col gap-6">
        <SectionHeader>Region</SectionHeader>

        <div class="flex items-center justify-between gap-4">
          <div>
            <Label>Currency</Label>
            <span class="text-muted-foreground text-sm">Used for visual representation only</span>
          </div>
          <ResponsiveSelect
            :options="currencyOptionsArray"
            :modelValue="currentUser?.preferences.currency"
            placeholder="Select Currency"
            title="Currency"
            description="Choose your preferred currency (visual only)"
            triggerClass="w-40 md:w-50"
            @select="(value) => updatePreference({ key: 'currency', value })"
          />
        </div>
      </div>
    </div>
  </div>
</template>
