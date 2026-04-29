<script setup lang="ts">
import { computed } from "vue";

import ResponsiveSelect, { type ResponsiveSelectOption } from "@/components/forms/ResponsiveSelect.vue";

import { FUEL_TYPES, getOdometerUnit, ODOMETER_TYPES } from "@repo/validation";
import type { CreateVehicleSchemaType } from "@repo/validation";

const props = defineProps<{ odometerType?: string }>();
const formState = defineModel<Partial<CreateVehicleSchemaType>>("formState", {
  required: true,
});

type OdometerType = NonNullable<CreateVehicleSchemaType["odometerType"]>;
type FuelType = NonNullable<CreateVehicleSchemaType["fuelType"]>;

const odometerTypeOptions = computed<ResponsiveSelectOption<OdometerType>[]>(() =>
  Object.values(ODOMETER_TYPES).map((type) => ({ value: type.code as OdometerType, label: type.label })),
);
const fuelTypeOptions = computed<ResponsiveSelectOption<FuelType>[]>(() =>
  Object.values(FUEL_TYPES).map((type) => ({ value: type.code as FuelType, label: type.label })),
);
</script>

<template>
  <section class="flex flex-1 flex-col gap-7">
    <div>
      <h1>A few details</h1>
      <p class="text-muted mt-1.5">Everything below is optional, skip if you'd rather add them later.</p>
    </div>

    <div class="space-y-5">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <UFormField label="Odometer type" name="odometerType">
          <ResponsiveSelect
            :options="odometerTypeOptions"
            :modelValue="formState.odometerType"
            placeholder="Select the odometer type"
            title="Select the vehicles odometer type"
            triggerClass="inputField"
            @update:model-value="formState.odometerType = $event"
          />
        </UFormField>

        <UFormField label="Fuel type" name="fuelType">
          <ResponsiveSelect
            :options="fuelTypeOptions"
            :modelValue="formState.fuelType"
            placeholder="Select the fuel type"
            title="Select the vehicles fuel type"
            triggerClass="inputField"
            @update:model-value="formState.fuelType = $event"
          />
        </UFormField>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <UFormField label="Odometer" name="odometer">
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
        <UFormField label="Year" name="year">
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
        <UFormField label="VIN" name="vin">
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
        <UFormField name="licensePlate" label="License plate">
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
