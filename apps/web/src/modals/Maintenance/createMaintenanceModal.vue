<script setup lang="ts">
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { useModalStore } from "@/stores/modal";
import {
  type MaintenanceOutput,
  type MaintenanceInput,
  type MaintenancePartInput,
  maintenanceSchema,
} from "@repo/validation";
import { computed, reactive, useTemplateRef, watch } from "vue";
import PartsFormField from "./components/partsFormField.vue";
import { useMaintenanceCreate } from "@/lib/queries/maintenances/maintenance-mutations";
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import MobilePartsView from "@/modals/Maintenance/components/MobilePartsView.vue";
import VehicleSelect from "../../components/vehicle-select/VehicleSelect.vue";
import { AppIcons } from "@/assets/AppIcons.ts";
import AppDateTimeInput from "@/components/forms/AppDateTimeInput.vue";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import { useEagerValidation } from "@/lib/composables/useEagerValidation";
import type { FormSubmitEvent } from "@nuxt/ui";

// Modal store
const modalStore = useModalStore();
const isModalOpen = computed(() => modalStore.isOpen && modalStore.type === "createMaintenance");

// Vehicle info
const { currentVehicleId } = useCurrentVehicle();
// const { currencySymbol } = useUserPreferences();

// Maintenance queries
const { mutateAsync: createMaintenanceAsync } = useMaintenanceCreate();

type CreateMaintenanceFormState = Partial<Omit<MaintenanceInput, "parts">> & {
  parts: MaintenancePartInput[];
};

const initialValues = (): CreateMaintenanceFormState => ({
  date: new Date(),
  vehicleId: currentVehicleId.value ?? undefined,
  odometer: undefined,
  totalCost: undefined,
  title: undefined,
  serviceProvider: undefined,
  notes: undefined,
  parts: [],
});

const formState = reactive<CreateMaintenanceFormState>(initialValues());
const formEl = useTemplateRef("formEl");

const { validateOn, onValidationError, resetValidation } = useEagerValidation();

const { vehicle, odometer } = useVehicleDisplay(computed(() => formState.vehicleId));

function handleClose() {
  Object.assign(formState, initialValues());
  modalStore.onClose();
}

async function onSubmit(event: FormSubmitEvent<MaintenanceOutput>) {
  try {
    await createMaintenanceAsync(event.data);
  } catch (error) {
    console.error("Error creating maintenance:", error);
    return;
  }
  handleClose();
}

const odometerPlaceholder = computed(() => {
  if (!odometer.value) return "0";
  return String(odometer.value);
});

watch(isModalOpen, (open) => {
  if (!open) return;
  // When opening the modal, clear the form and reset the odometer value
  Object.assign(formState, initialValues());
  formEl.value?.clear();
  resetValidation();
});

const isMobile = useIsMobile();
</script>

<template>
  <ResponsiveFormDialog
    :open="isModalOpen"
    @close="handleClose"
    title="Log maintenance"
    eyebrow="Maintenance"
    content-class="max-w-7xl"
  >
    <UForm
      :schema="maintenanceSchema"
      :state="formState"
      :validate-on="validateOn"
      @submit="onSubmit"
      @error="onValidationError"
      ref="formEl"
      data-cy="maintenance-form"
      class="grid grid-cols-1 lg:grid-cols-2 lg:gap-6"
    >
      <!-- Left column: form fields -->
      <div class="flex flex-col gap-4">
        <UFormField name="vehicleId" label="Vehicle" required>
          <VehicleSelect
            :value="formState.vehicleId"
            @valueChange="(value) => (formState.vehicleId = value)"
            placeholder="Select a vehicle"
          />
        </UFormField>

        <div class="gaps-md grid sm:grid-cols-2">
          <UFormField name="date" label="Date" required>
            <AppDateTimeInput
              v-model="formState.date"
              class="w-full"
              preventDeselect
              disableFuture
              data-cy="date-input"
            />
          </UFormField>
          <UFormField name="odometer" label="Odometer" required>
            <UInputNumber
              v-model="formState.odometer"
              :placeholder="odometerPlaceholder"
              :min="0"
              :increment="false"
              :decrement="false"
              class="w-full"
            />
          </UFormField>
        </div>

        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <UFormField name="title" label="Title" required>
            <UInput v-model="formState.title" type="text" placeholder="Oil change" :maxlength="100" class="w-full" />
          </UFormField>
          <UFormField name="totalCost" label="Total cost">
            <UInputNumber
              v-model="formState.totalCost"
              placeholder="0.00"
              :min="0.0"
              :increment="false"
              :decrement="false"
              class="w-full"
            />
          </UFormField>

          <!--          <FormInput name="totalCost" type="number" label="Total cost" :suffix="currencySymbol" placeholder="0.00" />-->
        </div>

        <UFormField name="seviceProvider" label="Service provider">
          <UInput
            v-model="formState.serviceProvider"
            :leadingIcon="AppIcons.location"
            type="text"
            placeholder="Service provider name"
            :maxlength="255"
            class="w-full [&_svg]:size-5"
          />
        </UFormField>

        <div v-if="isMobile" class="w-full space-y-1">
          <UFormField name="parts" label="Serviced Parts">
            <MobilePartsView v-model:parts="formState.parts" :selectedVehicle="vehicle" />
          </UFormField>
        </div>

        <UFormField name="notes" label="Notes">
          <UTextarea
            v-model="formState.notes"
            class="w-full"
            placeholder="Write your notes about the maintenance here..."
            :maxlength="1000"
            autoresize
          />
        </UFormField>
      </div>

      <!-- Right column: parts list (desktop only) -->
      <UFormField
        v-if="!isMobile"
        name="parts"
        label="Serviced Parts"
        class="flex h-full min-h-0 flex-1 flex-col lg:max-h-none"
        :ui="{ container: 'flex-1   ' }"
      >
        <PartsFormField
          v-model:parts="formState.parts"
          :selected-vehicle="vehicle"
          class="flex h-full min-h-0 flex-1"
        />
      </UFormField>
    </UForm>

    <template #footer>
      <UButton type="submit" @click="formEl?.submit()" loadingAuto label="Create Maintenance" size="lg" />
    </template>
  </ResponsiveFormDialog>
</template>
