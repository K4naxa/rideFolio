<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { useRouter } from "vue-router";
import z from "zod";
import {
  vehicleCreateSchema,
  type VehicleCreateInput,
  FUEL_TYPES,
  getOdometerUnit,
  ODOMETER_TYPES,
  type Vehicle,
} from "@repo/validation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useToast } from "@nuxt/ui/composables";
import { useVehicleCreate, useVehicleUpdate } from "@/lib/queries/vehicles/vehicle-mutations";
import { useVehicle, useVehicles, useVehicleTypes } from "@/lib/queries/vehicles/vehicle-queries";
import { useOverlay } from "@/lib/overlay/overlayRoutes.ts";
import { useRecordForm } from "@/lib/composables/useRecordForm";
import { applyServerError } from "@/lib/api.ts";
import OverlayPage from "@/lib/overlay/OverlayPage.vue";
import FormError from "@/components/forms/FormError.vue";
import AppNumberInput from "@/components/forms/AppNumberInput.vue";
import PillTabs from "@/components/ui/PillTabs.vue";
import VehicleTypePicker from "../components/VehicleTypePicker.vue";
import VehiclePhotoField from "../components/VehiclePhotoField.vue";
import { vehicleTypeIcon } from "../lib/vehicleType.ts";

/** The vehicle to edit, from `/vehicles/:id/edit`. Absent on `/vehicles/new`. */
const props = defineProps<{ id?: string }>();

const router = useRouter();
const toast = useToast();
const { close } = useOverlay();

const { data: editableVehicle } = useVehicle(computed(() => props.id));

const { mutateAsync: createVehicle } = useVehicleCreate();
const { mutateAsync: updateVehicle } = useVehicleUpdate();
const { data: vehicles } = useVehicles();
const { data: vehicleTypes } = useVehicleTypes();

const { formState, isNew } = useRecordForm<Vehicle, Partial<VehicleCreateInput>>({
  id: computed(() => props.id),
  record: editableVehicle,
  defaults: () => ({
    image: undefined,
    name: undefined,
    type: undefined,
    make: undefined,
    model: undefined,
    year: undefined,
    odometerType: "KILOMETER",
    vin: undefined,
    odometer: undefined,
    licensePlate: undefined,
    fuelType: "GASOLINE",
  }),
  toFormState: (vehicle) => ({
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
  }),
});

/** Marks the saved photo for removal. Sent with the update, so Close leaves the photo alone. */
const removeImage = ref(false);

const clientSchema = vehicleCreateSchema.extend({
  licensePlate: z
    .string()
    .optional()
    .refine(
      (value) =>
        !value ||
        !vehicles.value?.some((vehicle) => vehicle.licensePlate === value && vehicle.id !== editableVehicle.value?.id),
      { message: "License plate already exists" },
    ),
});

/*
  Type and odometer unit shape every log already written against the vehicle,
  and the odometer itself is advanced by those logs — the update endpoint drops
  all three. They stay visible on edit, read-only, rather than looking editable.
*/
const odometerUnitItems = computed(() =>
  Object.values(ODOMETER_TYPES).map((type) => ({ label: `${type.label}s`, value: type.code, disabled: !isNew.value })),
);
const fuelTypeItems = Object.values(FUEL_TYPES).map((type) => ({ label: type.label, value: type.code }));

const vinLength = computed(() => formState.vin?.length ?? 0);

const formRef = useTemplateRef("form");
const formError = ref<string | null>(null);

async function onSubmit(event: FormSubmitEvent<VehicleCreateInput>) {
  formError.value = null;

  try {
    if (isNew.value) {
      const { newVehicleId } = await createVehicle(event.data);
      toast.add({
        title: "Vehicle created",
        description: "Your vehicle has been successfully created.",
        color: "success",
      });
      /*
        `replace`, so Back from the new vehicle's page goes wherever the user
        came from rather than back into the form that just created it.
      */
      void router.replace(`/vehicles/${newVehicleId}`);
    } else {
      await updateVehicle({ vehicleId: props.id!, data: { ...event.data, removeImage: removeImage.value } });
      toast.add({
        title: "Vehicle updated",
        description: "Your vehicle has been successfully updated.",
        color: "success",
      });
      close();
    }
  } catch (error) {
    applyServerError(error, formRef, formError);
  }
}
</script>

<template>
  <OverlayPage
    dismiss="close"
    :title="isNew ? 'New vehicle' : 'Edit vehicle'"
    eyebrow="Vehicle"
    eyebrow-class="text-primary bg-primary/10"
    :icon="vehicleTypeIcon(formState.type)"
    content-class="max-w-2xl"
  >
    <UForm ref="form" :schema="clientSchema" :state="formState" @submit="onSubmit" class="flex flex-col gap-4">
      <FormError :message="formError" />

      <UFormField name="image">
        <VehiclePhotoField
          v-model="formState.image"
          v-model:removed="removeImage"
          :current="editableVehicle?.image"
          :type="formState.type"
        />
      </UFormField>

      <UFormField
        name="type"
        label="Type"
        required
        :help="isNew ? undefined : 'Type is set when the vehicle is created.'"
      >
        <VehicleTypePicker v-model="formState.type" :items="vehicleTypes ?? []" :locked="!isNew" />
      </UFormField>

      <UFormField name="name" label="Name" required>
        <UInput
          v-model="formState.name"
          placeholder="e.g. Daily driver"
          autocomplete="off"
          class="w-full"
          data-cy="name"
        />
      </UFormField>

      <div
        class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_4.75rem] gap-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_5.5rem]"
      >
        <UFormField name="make" label="Make" hint="Optional">
          <UInput v-model="formState.make" placeholder="Toyota" autocomplete="off" class="w-full" data-cy="make" />
        </UFormField>
        <UFormField name="model" label="Model" hint="Optional">
          <UInput v-model="formState.model" placeholder="Corolla" autocomplete="off" class="w-full" data-cy="model" />
        </UFormField>
        <UFormField name="year" label="Year" hint="Optional">
          <AppNumberInput
            v-model="formState.year"
            placeholder="YYYY"
            inputmode="numeric"
            autocomplete="off"
            class="w-full"
            data-cy="year"
          />
        </UFormField>
      </div>

      <div class="my-1 row-divider" aria-hidden="true" />

      <div class="grid items-start gap-4 sm:grid-cols-2">
        <UFormField
          name="odometerType"
          label="Odometer unit"
          required
          :help="isNew ? undefined : 'Unit is set when the vehicle is created.'"
        >
          <PillTabs
            :items="odometerUnitItems"
            v-model="formState.odometerType"
            aria-label="Odometer unit"
            class="bg-muted/50"
            grow
          />
        </UFormField>

        <UFormField
          name="odometer"
          :label="isNew ? 'Current odometer' : 'Odometer'"
          hint="Optional"
          :help="isNew ? undefined : 'Your logs keep this up to date.'"
        >
          <AppNumberInput
            v-model="formState.odometer"
            placeholder="0"
            :disabled="!isNew"
            class="w-full"
            data-cy="odometer"
          >
            <template #trailing>
              <span class="text-muted">{{ getOdometerUnit(formState.odometerType) }}</span>
            </template>
          </AppNumberInput>
        </UFormField>
      </div>

      <UFormField name="fuelType" label="Fuel type" required>
        <PillTabs :items="fuelTypeItems" v-model="formState.fuelType" aria-label="Fuel type" class="bg-muted/50" grow />
      </UFormField>

      <div class="my-1 row-divider" aria-hidden="true" />

      <div class="grid items-start gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <UFormField name="licensePlate" label="License plate" hint="Optional">
          <UInput
            :model-value="formState.licensePlate"
            @update:model-value="(value: string | number) => (formState.licensePlate = String(value).toUpperCase())"
            placeholder="ABC-123"
            autocomplete="off"
            :maxlength="10"
            class="w-full"
            :ui="{ base: 'tracking-wide' }"
            data-cy="license-plate"
          />
        </UFormField>

        <!-- Hint taken out of flow, as in the refill form's odometer: it appears
             once typing starts, and in flow it would grow this label row past the
             license plate's and push the two inputs out of line. -->
        <UFormField
          name="vin"
          label="VIN"
          :ui="{
            labelWrapper: 'relative pe-14',
            hint: 'absolute inset-e-0 top-1/2 -translate-y-1/2 leading-none',
          }"
        >
          <!-- "Optional" like the other optional fields until typing starts, then the counter. -->
          <template #hint>
            <span
              v-if="vinLength"
              :class="vinLength === 17 ? 'text-success' : 'text-dimmed'"
              class="text-xs tabular-nums"
            >
              {{ vinLength }} / 17
            </span>
            <span v-else class="text-xs text-dimmed">Optional</span>
          </template>
          <UInput
            :model-value="formState.vin"
            @update:model-value="(value: string | number) => (formState.vin = String(value).toUpperCase())"
            placeholder="17 characters"
            autocomplete="off"
            :maxlength="17"
            class="w-full"
            :ui="{ base: 'tracking-wide' }"
            data-cy="vin"
          />
        </UFormField>
      </div>

      <button type="submit" class="hidden" />
    </UForm>

    <template #footer>
      <UButton
        :label="isNew ? 'Create vehicle' : 'Save changes'"
        color="primary"
        variant="solid"
        data-testid="submit"
        loading-auto
        @click="formRef?.submit()"
        class="w-full justify-center sm:w-auto"
      />
    </template>
  </OverlayPage>
</template>
