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

function handleChange(key: string, value: string) {
  updatePreference({ key: key as never, value });
}
</script>

<template>
  <section class="flex flex-1 flex-col gap-7">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight md:text-3xl">Welcome to RideFolio</h1>
      <p class="text-muted-foreground mt-1.5 text-[15px]">Let's tailor the app to the units you think in.</p>
    </div>

    <div class="space-y-5">
      <div class="grid gap-2">
        <Label class="text-sm font-medium">Fuel volume</Label>
        <ResponsiveSelect
          inputStyle
          :options="volumeUnits"
          :modelValue="user?.preferences.volumeUnit"
          placeholder="Select unit"
          title="Fuel volume unit"
          description="Used when creating refills and for consumption calculations"
          triggerClass="w-full"
          @select="(v) => handleChange('volumeUnit', v)"
        />
      </div>

      <div class="grid gap-2">
        <Label class="text-sm font-medium">Distance consumption</Label>
        <ResponsiveSelect
          inputStyle
          :options="distanceConsumptionUnits"
          :modelValue="user?.preferences.consumptionUnitCode_distance"
          placeholder="Select unit"
          title="Distance consumption units"
          description="Used to display consumption values inside the app"
          triggerClass="w-full"
          @select="(v) => handleChange('consumptionUnitCode_distance', v)"
        />
      </div>

      <div class="grid gap-2">
        <Label class="text-sm font-medium">Hourly consumption</Label>
        <ResponsiveSelect
          inputStyle
          :options="hourlyConsumptionUnits"
          :modelValue="user?.preferences.consumptionUnitCode_hour"
          placeholder="Select unit"
          title="Hourly consumption units"
          description="Used to display consumption values inside the app"
          triggerClass="w-full"
          @select="(v) => handleChange('consumptionUnitCode_hour', v)"
        />
      </div>

      <div class="grid gap-2">
        <Label class="text-sm font-medium">Currency</Label>
        <ResponsiveSelect
          inputStyle
          :options="currencies"
          :modelValue="user?.preferences.currency"
          placeholder="Select currency"
          title="Currency"
          triggerClass="w-full"
          @select="(v) => handleChange('currency', v)"
        />
      </div>
    </div>
  </section>
</template>
