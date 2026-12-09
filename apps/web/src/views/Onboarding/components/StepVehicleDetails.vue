<script setup lang="ts">
import ResponsiveSelect from "@/components/forms/ResponsiveSelect.vue";
import type { VehicleCreateInput } from "@repo/validation";
import { FUEL_TYPES, getOdometerUnit, ODOMETER_TYPES } from "@repo/validation";

const props = defineProps<{ odometerType?: string }>();
const formState = defineModel<Partial<VehicleCreateInput>>("formState", {
  required: true,
});
</script>

<template>
  <section class="flex flex-1 flex-col gap-7">
    <div>
      <h1>A few details</h1>
      <p class="mt-1.5 text-muted">Everything below is optional, skip if you'd rather add them later.</p>
    </div>

    <div class="space-y-5">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <UFormField label="Odometer type" name="odometerType">
          <ResponsiveSelect
            :items="Object.values(ODOMETER_TYPES)"
            v-model="formState.odometerType"
            value-key="code"
            placeholder="Select the odometer type"
            title="Select the vehicles odometer type"
            triggerClass="w-full"
          />
        </UFormField>

        <UFormField label="Fuel type" name="fuelType">
          <ResponsiveSelect
            :items="Object.values(FUEL_TYPES)"
            v-model="formState.fuelType"
            value-key="code"
            triggerClass="w-full"
            placeholder="Select the fuel type"
            title="Select the vehicles fuel type"
          />
        </UFormField>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <UFormField label="Odometer" name="odometer" hint="Optional">
          <UInput
            class="w-full"
            v-model="formState.odometer"
            :placeholder="Number(300000).toLocaleString()"
            type="number"
            autocomplete="off"
            :min="0"
            input-mode="numeric"
            data-cy="odometer"
          >
            <template v-if="props.odometerType" #trailing> {{ getOdometerUnit(props.odometerType) }} </template>
          </UInput>
        </UFormField>
        <UFormField label="Year" name="year" hint="Optional">
          <UInput
            class="w-full"
            v-model="formState.year"
            placeholder="YYYY"
            type="number"
            autocomplete="off"
            :min="1900"
            :max="new Date().getFullYear()"
            data-cy="year"
          />
        </UFormField>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <UFormField label="VIN" name="vin" hint="Optional">
          <UInput
            class="w-full"
            v-model="formState.vin"
            placeholder="14 character VIN"
            toUpperCase
            type="text"
            data-cy="vin"
            autocomplete="off"
            @update:model-value="(v) => (formState.vin = typeof v === 'string' ? v.toUpperCase() : v)"
          />
        </UFormField>
        <UFormField name="licensePlate" label="License plate" hint="Optional">
          <UInput
            class="w-full"
            v-model="formState.licensePlate"
            placeholder="ABC-123"
            toUpperCase
            type="text"
            autocomplete="off"
            @update:model-value="(v) => (formState.licensePlate = typeof v === 'string' ? v.toUpperCase() : v)"
            data-cy="license-plate"
            :maxLength="10"
          />
        </UFormField>
      </div>
    </div>
  </section>
</template>
