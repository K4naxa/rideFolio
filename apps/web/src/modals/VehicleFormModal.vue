<script setup lang="ts">
import { type IconProps } from "@/components/icons/Icon.vue";

import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import { useVehicleCreate, useVehicleUpdate } from "@/lib/queries/vehicles/vehicle-mutations";
import { useVehicleByIdQuery, useVehiclesAll, useVehicleTypes } from "@/lib/queries/vehicles/vehicle-queries";
import { useModalStore } from "@/stores/modal";
import {
  CreateVehicleSchema,
  type CreateVehicleSchemaType,
  FUEL_TYPES,
  type FuelTypeCode,
  getOdometerUnit,
  ODOMETER_TYPES,
  type OdometerTypeCode,
} from "@repo/validation";
import { computed, reactive, watch } from "vue";
import { useRouter } from "vue-router";
import { toast } from "vue-sonner";
import z from "zod";
import type { ResponsiveSelectOption } from "@/components/forms/ResponsiveSelect.vue";
import ResponsiveSelect from "@/components/forms/ResponsiveSelect.vue";
import SectionHeader from "@/components/ui/SectionHeader.vue";
import type { FormSubmitEvent } from "@nuxt/ui";
import { AppIcons } from "../assets/AppIcons.ts";

const router = useRouter();

// Modal logic
const modalStore = useModalStore();
const isModalOpen = computed(() => modalStore.isOpen && modalStore.type === "createVehicle");
const { data: editableVehicle } = useVehicleByIdQuery(
  computed(() => (isModalOpen.value ? modalStore.itemId : undefined)),
);
const isCreatingNew = computed(() => !modalStore.itemId);
function handleClose() {
  modalStore.onClose();
}

const { mutateAsync: createVehicleAsync } = useVehicleCreate();
const { mutateAsync: updateVehicleAsync } = useVehicleUpdate();
const { data: vehicles } = useVehiclesAll();
const { data: vehicleTypes } = useVehicleTypes({ enabled: isModalOpen });

const clientSchema = CreateVehicleSchema.extend({
  licensePlate: z
    .string()
    .optional()
    .refine(
      async (value) => {
        if (!value) return true;

        if (!vehicles) return true;
        return !vehicles.value?.find(
          ({ vehicleData }) => vehicleData.licensePlate === value && vehicleData.id !== editableVehicle.value?.id,
        );
      },
      { message: "License plate already exists" },
    ),
});

const initialState: CreateVehicleSchemaType = {
  image: undefined,
  name: "",
  type: "",
  make: undefined,
  model: undefined,
  year: undefined,
  odometerType: "KILOMETER",
  vin: undefined,
  odometer: undefined,
  licensePlate: undefined,
  fuelType: "GASOLINE",
};

const formState = reactive<CreateVehicleSchemaType>(initialState);

async function onSubmit(values: FormSubmitEvent<CreateVehicleSchemaType>) {
  if (isCreatingNew.value) {
    await createVehicleAsync(values.data, {
      onSuccess: (data) => {
        toast.success("Vehicle created successfully");
        handleClose();
        setTimeout(() => {
          router.push(`/vehicles/${data.newVehicleId}`);
        }, 100);
      },
    });
  } else {
    if (!editableVehicle.value?.id) {
      toast.error("Failed to update vehicle. Please try again.");
      return;
    }
    await updateVehicleAsync(
      { vehicleId: editableVehicle.value.id, data: values.data },
      {
        onSuccess: () => {
          toast.success("Vehicle updated successfully");
          handleClose();
        },
        onError: () => {
          toast.error("Failed to update vehicle. Please try again.");
        },
      },
    );
  }
}

const vehicleTypeOptions = computed<ResponsiveSelectOption[]>(() =>
  (vehicleTypes?.value ?? []).map((type) => ({
    value: type.code,
    label: type.code,
    icon: (type.icon as IconProps["name"]) ?? "otherVehicle",
  })),
);

const odometerTypeOptions = computed<ResponsiveSelectOption[]>(() =>
  Object.values(ODOMETER_TYPES).map((type) => ({ value: type.code, label: type.label })),
);

const fuelTypeOptions = computed<ResponsiveSelectOption[]>(() =>
  Object.values(FUEL_TYPES).map((type) => ({ value: type.code, label: type.label })),
);

watch([isModalOpen, editableVehicle], ([open, vehicle]) => {
  if (open && vehicle) {
    Object.assign(formState, {
      name: vehicle.name,
      type: vehicle.type.code,
      make: vehicle.make || "",
      model: vehicle.model || "",
      year: vehicle.year || undefined,
      odometerType: vehicle.odometerData?.type || undefined,
      vin: vehicle.vin || "",
      odometer: vehicle.odometerData?.value || undefined,
      licensePlate: vehicle.licensePlate || "",
      fuelType: vehicle.fuelType || undefined,
    });
  } else {
    Object.assign(formState, initialState);
  }
});
</script>

<template>
  <ResponsiveFormDialog
    :open="isModalOpen"
    @close="handleClose"
    :title="isCreatingNew ? 'Create vehicle' : 'Edit vehicle'"
    :description="
      isCreatingNew
        ? 'Fill in the details below to add a new vehicle to your garage.'
        : 'Edit the details of your vehicle.'
    "
    content-class="max-w-3xl"
  >
    <UForm ref="form" :schema="clientSchema" :state="formState" @submit="onSubmit" class="space-y-8">
      <!-- Image Upload -->
      <UFormField name="image" label="Vehicle image">
        <UFileUpload
          :icon="AppIcons.camera"
          label="Drop the vehicles image here"
          description="JPG, PNG, Gif, WEBP (max. 10MB)"
          v-model="formState.image"
          accept="image/*"
          class="[&_svg]:h-5 [&_svg]:w-5"
        />
      </UFormField>

      <!-- Identity -->
      <div class="space-y-4">
        <SectionHeader>Vehicle info</SectionHeader>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <UFormField name="name" label="Vehicle name" required>
            <UInput
              v-model="formState.name"
              placeholder="What should we call this vehicle? "
              type="text"
              data-cy="name"
              autocomplete="off"
              class="span-co w-full"
            />
          </UFormField>

          <UFormField name="type" required label="Vehicle type">
            <ResponsiveSelect
              :options="vehicleTypeOptions"
              v-model="formState.type"
              placeholder="What type of vehicle is this?"
              title="Select the vehicles type"
              triggerClass="w-full"
            />
          </UFormField>
        </div>

        <!-- Vehicle info -->

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <UFormField name="make" label="Make">
            <UInput
              v-model="formState.make"
              placeholder="Toyota..."
              name="make"
              type="text"
              data-cy="make"
              autocomplete="off"
              class="w-full"
            />
          </UFormField>

          <UFormField name="model" label="Model">
            <UInput
              v-model="formState.model"
              placeholder="Corolla..."
              type="text"
              data-cy="model"
              autocomplete="off"
              class="w-full"
            />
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
      </div>

      <!-- Tracking setup -->
      <div class="space-y-4">
        <SectionHeader>Tracking</SectionHeader>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <UFormField label="Odometer type" name="odometerType">
            <ResponsiveSelect
              :options="odometerTypeOptions"
              v-model="formState.odometerType"
              placeholder="Select the odometer type"
              title="Select the vehicles odometer type"
              triggerClass="w-full"
              @update:model-value="formState.odometerType = $event as OdometerTypeCode"
            />
          </UFormField>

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
              <template v-if="formState.odometerType" #trailing>
                {{ getOdometerUnit(formState.odometerType) }}
              </template>
            </UInput>
          </UFormField>
          <UFormField label="Fuel type" name="fuelType">
            <ResponsiveSelect
              :options="fuelTypeOptions"
              v-model="formState.fuelType"
              placeholder="Select the fuel type"
              title="Select the vehicles fuel type"
              triggerClass="w-full"
              @update:model-value="formState.fuelType = $event as FuelTypeCode"
            />
          </UFormField>
        </div>
      </div>

      <!-- Registration -->
      <div class="space-y-4">
        <SectionHeader>Registration</SectionHeader>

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

      <div class="flex items-center justify-between gap-4">
        <UButton
          :label="isCreatingNew ? 'Create vehicle' : 'Update vehicle'"
          type="submit"
          data-cy="submit"
          loading-auto
          class="ml-auto w-full justify-center sm:w-fit"
        />
      </div>
    </UForm>
  </ResponsiveFormDialog>
</template>
