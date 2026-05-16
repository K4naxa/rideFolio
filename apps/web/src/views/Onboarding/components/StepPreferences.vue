<script setup lang="ts">
import { computed } from "vue";

import Label from "@/components/ui/label/Label.vue";
import ResponsiveSelect from "@/components/forms/ResponsiveSelect.vue";

import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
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

const { user } = useCurrentUser();
const { mutateAsync: updatePreference } = useUserPreferenceUpdate();

const volumeUnits = computed(() =>
  Object.values(VOLUME_UNITS).map((unit) => ({
    value: unit.code,
    label: getVolumeUnitNamekey(unit.code),
  })),
);
const currencies = computed(() =>
  Object.values(CURRENCIES).map((currency) => ({
    value: currency.code,
    label: `${getCurrencyName(currency.code)} (${getCurrencySymbol(currency.code)})`,
  })),
);
const distanceConsumptionUnits = consumptionUnits_distance.map((unit) => ({
  value: unit.code,
  label: getConsumptionUnitNamekey(unit.code),
}));
const hourlyConsumptionUnits = consumptionUnits_hour.map((unit) => ({
  value: unit.code,
  label: getConsumptionUnitNamekey(unit.code),
}));

function handleChange(key: string, value: string | undefined) {
  if (!value) return;
  updatePreference({ key: key as never, value });
}
</script>

<template>
  <section class="flex flex-1 flex-col gap-8">
    <div>
      <h1>Welcome to RideFolio</h1>
      <p class="text-muted mt-1.5">Let's tailor the app to the units you think in.</p>
    </div>

    <div class="space-y-4">
      <div class="flex flex-col gap-2 sm:flex-row">
        <div class="flex flex-1 flex-col">
          <Label class="text-sm font-medium">Fuel volume</Label>
          <span class="text-muted-foreground text-sm">What volume unit do you use when refueling? </span>
        </div>
        <ResponsiveSelect
          :items="volumeUnits"
          value-key="value"
          :modelValue="user?.preferences.volumeUnit"
          placeholder="Select unit"
          title="Fuel volume unit"
          description="Used when creating refills and for consumption calculations"
          triggerClass="w-full sm:w-42"
          @select="(v) => handleChange('volumeUnit', v)"
        />
      </div>

      <div class="flex flex-col gap-2 sm:flex-row">
        <div class="flex flex-1 flex-col">
          <Label class="text-sm font-medium">Currency</Label>
          <span class="text-muted-foreground text-sm">Only used for visual representation * </span>
        </div>
        <ResponsiveSelect
          :items="currencies"
          value-key="value"
          :modelValue="user?.preferences.currency"
          placeholder="Select currency"
          title="Currency"
          triggerClass="w-full sm:w-42"
          @select="(v) => handleChange('currency', v)"
        />
      </div>

      <section class="mt-8 flex flex-col">
        <SectionHeader> Consumption units </SectionHeader>

        <div class="mt-4 flex flex-col gap-2 sm:flex-row">
          <div class="flex flex-1 flex-col">
            <Label class="text-sm font-medium">Distance odometer</Label>
            <span class="text-muted-foreground text-sm"> Preferred units for distance consumption. </span>
          </div>
          <ResponsiveSelect
            :items="distanceConsumptionUnits"
            value-key="value"
            :modelValue="user?.preferences.consumptionUnitCode_distance"
            placeholder="Select unit"
            title="Distance consumption units"
            description="Used to display consumption values inside the app"
            triggerClass="w-full sm:w-42"
            @select="(v) => handleChange('consumptionUnitCode_distance', v)"
          />
        </div>

        <div class="mt-4 flex flex-col gap-2 sm:flex-row">
          <div class="flex flex-1 flex-col">
            <Label class="text-sm font-medium">Hourly odometer</Label>
            <span class="text-muted-foreground text-sm"> Preferred units for hourly consumption. </span>
          </div>
          <ResponsiveSelect
            :items="hourlyConsumptionUnits"
            value-key="value"
            :modelValue="user?.preferences.consumptionUnitCode_hour"
            placeholder="Select unit"
            title="Hourly consumption units"
            description="Used to display consumption values inside the app"
            triggerClass="w-full sm:w-42"
            @select="(v) => handleChange('consumptionUnitCode_hour', v)"
          />
        </div>
      </section>
    </div>
  </section>
</template>
