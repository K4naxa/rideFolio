<script setup lang="ts">
import { computed, provide, reactive, toRef, useTemplateRef } from "vue";
import { useRouter } from "vue-router";
import { serviceBodySchema, type ServiceBodyCreate } from "@repo/validation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import { useResponsiveFormNavigation } from "@/lib/composables/useResponsiveFormNavigation.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import VehicleSelect from "@/components/vehicle-select/VehicleSelect.vue";
import { useServiceRecordCreate } from "@/lib/queries/services/service-mutations";
import ServicePartsFormSection from "../components/ServicePartsFormSection.vue";
import { useServicePartOptions } from "../composables/useServicePartOptions.ts";
import { useServiceRecordFormPartCleaner } from "../composables/useServiceRecordFormPartCleaner.ts";

const router = useRouter();
const isMobile = useIsMobile();

const { goBack } = useResponsiveFormNavigation(router);

// Reads the route's vehicle, or the one on the page this form was opened over.
const { currentVehicleId } = useCurrentVehicle();

const { mutateAsync: createServiceRecord } = useServiceRecordCreate();

const formEl = useTemplateRef("formEl");
const formState = reactive<Partial<ServiceBodyCreate> & { date: Date; parts: ServiceBodyCreate["parts"] }>({
  date: new Date(),
  vehicleId: currentVehicleId.value ?? undefined,
  odometer: undefined,
  totalCost: undefined,
  title: undefined,
  serviceProvider: undefined,
  notes: undefined,
  parts: [],
});

const { odometer, type: selectedVehicleType } = useVehicleDisplay(computed(() => formState.vehicleId));

const partOptions = useServicePartOptions(selectedVehicleType);
const { availableParts: partsList, availablePositions } = partOptions;

// Cleans up the parts list when the vehicle type changes, removing any parts that are no longer valid for the new vehicle type.
useServiceRecordFormPartCleaner(toRef(formState, "parts"), selectedVehicleType, partOptions);

async function onSubmit(event: FormSubmitEvent<ServiceBodyCreate>) {
  try {
    await createServiceRecord(event.data);
  } catch (error) {
    console.error("Error creating service record:", error);
    return;
  }
  goBack();
}

// These values are needed deep in the parts form field, so we provide them here for injection.
provide("availablePositions", availablePositions);
provide("partsList", partsList);
</script>

<template>
  <ResponsiveFormDialog
    :open="true"
    @close="goBack()"
    title="Log service"
    eyebrow="Service Record"
    content-class="max-w-7xl"
    submit-label="Save"
    @submit="formEl?.submit()"
  >
    <UForm
      :schema="serviceBodySchema"
      :state="formState"
      @submit="onSubmit"
      ref="formEl"
      data-cy="service-form"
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

        <div class="gaps-sm lg:gaps-md grid grid-cols-2">
          <UFormField name="date" label="Date" required>
            <AppDateInput v-model="formState.date" class="w-full" preventDeselect disableFuture data-cy="date-input" />
          </UFormField>
          <UFormField name="date" label="Time" required>
            <AppTimeInput v-model="formState.date" class="w-full" data-cy="time-input" />
          </UFormField>
        </div>

        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <UFormField name="title" label="Title" required>
            <UInput v-model="formState.title" type="text" placeholder="Oil change" :maxlength="100" class="w-full" />
          </UFormField>
          <UFormField name="odometer" label="Odometer" required>
            <UInputNumber
              v-model="formState.odometer"
              :placeholder="odometer ? odometer.toLocaleString() : '0'"
              :min="0"
              :increment="false"
              :decrement="false"
              class="w-full"
            />
          </UFormField>
        </div>

        <div class="gaps-md grid sm:grid-cols-2">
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
        </div>

        <section v-if="isMobile" class="h-fit">
          <ServicePartsFormSection v-model:formParts="formState.parts" class="flex h-full min-h-0 flex-1" />
        </section>

        <UFormField name="notes" label="Notes">
          <UTextarea
            v-model="formState.notes"
            class="w-full"
            placeholder="Write your notes about the service here..."
            :maxlength="1000"
            autoresize
          />
        </UFormField>
      </div>

      <!-- Right column: parts list (desktop only) -->
      <section v-if="!isMobile" class="flex h-full min-h-0 flex-1 flex-col lg:max-h-none">
        <ServicePartsFormSection v-model:formParts="formState.parts" class="flex h-full min-h-0 flex-1" />
      </section>
    </UForm>

    <template #footer>
      <UButton type="submit" @click="formEl?.submit()" loadingAuto label="Create Service" size="lg" />
    </template>
  </ResponsiveFormDialog>
</template>
