<!--
  VehicleFormView.vue — the vehicle form as a route.

  Replaces VehicleFormModal. Fields are carried over unchanged. What differs is
  where the form gets its identity: the modal asked the store whether it was
  open and what id it held, and had to reseed itself on every open. A route
  answers both from its own params and mounts fresh, so the only thing left to
  wait for is the server's copy on an edit.
-->
<script setup lang="ts">
import { computed, reactive, useTemplateRef, watch } from "vue";
import { useRouter } from "vue-router";
import z from "zod";
import {
  vehicleCreateSchema,
  type VehicleCreateInput,
  FUEL_TYPES,
  getOdometerUnit,
  ODOMETER_TYPES,
} from "@repo/validation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useToast } from "@nuxt/ui/composables";
import { useVehicleCreate, useVehicleUpdate } from "@/lib/queries/vehicles/vehicle-mutations";
import { useVehicle, useVehicles, useVehicleTypes } from "@/lib/queries/vehicles/vehicle-queries";
import { useResponsiveFormNavigation } from "@/lib/composables/useResponsiveFormNavigation.ts";
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import ResponsiveSelect from "@/components/forms/ResponsiveSelect.vue";
import SectionHeader from "@/components/ui/SectionHeader.vue";
import { AppIcons } from "@/assets/AppIcons.ts";

/** The vehicle to edit, from `/vehicles/:id/edit`. Absent on `/vehicles/new`. */
const props = defineProps<{ id?: string }>();

const router = useRouter();
const toast = useToast();
const { goBack } = useResponsiveFormNavigation(router);

/*
  Keyed off the route, not off the loaded record: an edit that is still
  fetching has no vehicle yet, and `!editableVehicle` would call that a create
  — which would enable the type and odometer-type selects that an existing
  vehicle is not allowed to change.
*/
const isCreatingNew = computed(() => !props.id);

const { data: editableVehicle } = useVehicle(computed(() => props.id));

const { mutateAsync: createVehicleAsync } = useVehicleCreate();
const { mutateAsync: updateVehicleAsync } = useVehicleUpdate();
const { data: vehicles } = useVehicles();
const { data: vehicleTypes } = useVehicleTypes();

const clientSchema = vehicleCreateSchema.extend({
  licensePlate: z
    .string()
    .optional()
    .refine(
      async (value) => {
        if (!value) return true;

        if (!vehicles) return true;
        return !vehicles.value?.find(
          (vehicle) => vehicle.licensePlate === value && vehicle.id !== editableVehicle.value?.id,
        );
      },
      { message: "License plate already exists" },
    ),
});

const formState = reactive<VehicleCreateInput>({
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
});

const formRef = useTemplateRef("form");

// On an edit the record arrives after mount.
watch(editableVehicle, (vehicle) => {
  if (!vehicle) return;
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
});

async function onSubmit(values: FormSubmitEvent<VehicleCreateInput>) {
  if (isCreatingNew.value) {
    await createVehicleAsync(values.data, {
      onSuccess: (data) => {
        toast.add({
          title: "Vehicle created",
          description: "Your vehicle has been successfully created.",
          color: "success",
        });
        /*
          `replace`, so Back from the new vehicle's page goes wherever the user
          came from rather than back into the form that just created it.
        */
        void router.replace(`/vehicles/${data.newVehicleId}`);
      },
    });
  } else {
    if (!editableVehicle.value?.id) {
      toast.add({
        title: "Failed to update vehicle",
        description: "No active vehicle found",
        color: "error",
      });
      return;
    }
    await updateVehicleAsync(
      { vehicleId: editableVehicle.value.id, data: values.data },
      {
        onSuccess: () => {
          toast.add({
            title: "Vehicle updated",
            description: "Your vehicle has been successfully updated.",
            color: "success",
          });
          goBack();
        },
        onError: () => {
          toast.add({
            title: "Failed to update vehicle",
            description: "Please try again later.",
            color: "error",
          });
        },
      },
    );
  }
}
</script>

<template>
  <ResponsiveFormDialog
    :open="true"
    @close="goBack()"
    :title="isCreatingNew ? 'Create vehicle' : 'Edit vehicle'"
    eyebrow="Vehicle"
    :description="
      isCreatingNew
        ? 'Fill in the details below to add a new vehicle to your garage.'
        : 'Edit the details of your vehicle.'
    "
    content-class="max-w-3xl"
    :submit-label="isCreatingNew ? 'Create' : 'Save'"
    @submit="formRef?.submit()"
  >
<UForm
      ref="form"
      :schema="clientSchema"
      :state="formState"
      @submit="onSubmit"
      class="space-y-8"
    >
      <!-- Image Upload -->
      <UFormField name="image" label="Vehicle image">
        <UFileUpload
          :icon="AppIcons.camera"
          label="Drop the vehicles image here"
          description="JPG, PNG, Gif, WEBP (max. 10MB)"
          v-model="formState.image"
          accept="image/*"
          class="[&_svg]:size-5"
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
              :items="vehicleTypes || []"
              data-testid="vehicle-type-select"
              value-key="code"
              label-key="code"
              v-model="formState.type"
              placeholder="What type of vehicle is this?"
              :disabled="!isCreatingNew"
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
              :items="Object.values(ODOMETER_TYPES)"
              value-key="code"
              data-testid="odometer-type-select"
              :disabled="!isCreatingNew"
              v-model="formState.odometerType"
              placeholder="Select the odometer type"
              title="Select the vehicles odometer type"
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
              :items="Object.values(FUEL_TYPES)"
              value-key="code"
              data-testid="fuel-type-select"
              v-model="formState.fuelType"
              placeholder="Select the fuel type"
              title="Select the vehicles fuel type"
              triggerClass="w-full"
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
              @update:model-value="
                (v) => (formState.vin = typeof v === 'string' ? v.toUpperCase() : v)
              "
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
              @update:model-value="
                (v) => (formState.licensePlate = typeof v === 'string' ? v.toUpperCase() : v)
              "
              data-cy="license-plate"
              :maxLength="10"
            />
          </UFormField>
        </div>
      </div>
    </UForm>

    <template #footer>
      <UButton
        :label="isCreatingNew ? 'Create vehicle' : 'Update vehicle'"
        data-testid="submit"
        loading-auto
        @click="formRef?.submit()"
        class="ml-auto w-full justify-center sm:w-fit"
      />
    </template>
  </ResponsiveFormDialog>
</template>
