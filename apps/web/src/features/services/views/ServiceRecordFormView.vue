<script setup lang="ts">
import { computed, provide, ref, toRef, useTemplateRef } from "vue";
import { useRouter } from "vue-router";
import { serviceBodySchema, type ServiceBodyCreate, type ServiceRecordView } from "@repo/validation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import { useResponsiveFormNavigation } from "@/lib/composables/useResponsiveFormNavigation.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import VehicleSelect from "@/components/vehicle-select/VehicleSelect.vue";
import { useServiceRecordCreate, useServiceRecordUpdate } from "@/lib/queries/services/service-mutations";
import ServicePartsFormSection from "../components/ServicePartsFormSection.vue";
import { useServicePartOptions } from "../composables/useServicePartOptions.ts";
import { useServiceRecordFormPartCleaner } from "../composables/useServiceRecordFormPartCleaner.ts";
import { useUserPreferences } from "@/lib/composables/useUserPreferences.ts";
import { useRecordForm } from "@/lib/composables/useRecordForm.ts";
import { useServiceRecord } from "@/lib/queries/services/service-queries.ts";
import { applyServerError } from "@/lib/api.ts";
import { useToast } from "@nuxt/ui/composables";

const router = useRouter();
const isMobile = useIsMobile();
const toast = useToast();

const props = defineProps<{ id?: string }>();
const { data: editableServiceRecord } = useServiceRecord(computed(() => props.id));
const { currentVehicleId } = useCurrentVehicle();
const { currencySymbol } = useUserPreferences();

const { goBack } = useResponsiveFormNavigation(router);

const { mutateAsync: serviceRecordCreate } = useServiceRecordCreate();
const { mutateAsync: serviceRecordUpdate } = useServiceRecordUpdate();

// Form
const formError = ref<string | null>(null);
const formRef = useTemplateRef("form");
const { formState, isNew } = useRecordForm<
  ServiceRecordView,
  Partial<ServiceBodyCreate> & { date: Date; parts: ServiceBodyCreate["parts"] }
>({
  id: computed(() => props.id),
  record: editableServiceRecord,
  defaults: () => ({
    date: new Date(),
    vehicleId: currentVehicleId.value ?? undefined,
    odometer: undefined,
    costTotal: undefined,
    title: undefined,
    serviceProvider: undefined,
    notes: undefined,
    parts: [],
  }),
  toFormState: (serviceRecord) => ({
    date: serviceRecord.date,
    vehicleId: serviceRecord.vehicleId,
    odometer: serviceRecord.odometerData.value ?? undefined,
    costTotal: serviceRecord.costTotal ?? undefined,
    title: serviceRecord.title,
    serviceProvider: serviceRecord.serviceProvider ?? undefined,
    notes: serviceRecord.notes ?? undefined,
    parts: serviceRecord.items.map((item) => ({
      rawPartName: item.rawPartName,
      canonicalPartId: item.canonicalPartId ?? undefined,
      cost: item.cost ?? undefined,
      notes: item.notes ?? undefined,
      positions: item.positions ?? [],
      productName: item.productName ?? undefined,
    })),
  }),
});

const { odometer, odometerUnit, type: selectedVehicleType } = useVehicleDisplay(computed(() => formState.vehicleId));

const partOptions = useServicePartOptions(selectedVehicleType);
const { availableParts: partsList, availablePositions } = partOptions;

// Cleans up the parts list when the vehicle type changes, removing any parts that are no longer valid for the new vehicle type.
useServiceRecordFormPartCleaner(toRef(formState, "parts"), selectedVehicleType, partOptions);

async function onSubmit(event: FormSubmitEvent<ServiceBodyCreate>) {
  try {
    if (isNew.value) {
      await serviceRecordCreate(event.data);
      toast.add({
        color: "success",
        title: "Service record created.",
        description: "You can view it from timeline",
      });
    } else {
      await serviceRecordUpdate({ id: props.id!, data: event.data });
      toast.add({
        color: "success",
        title: "Service record updated.",
        description: "Your changes have been saved.",
      });
    }
  } catch (error) {
    applyServerError(error, formRef, formError);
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
    :title="isNew ? 'New service' : 'Edit service'"
    eyebrow="Service Record"
    eyebrow-class="bg-service/10 text-service"
    icon="service"
    content-class="max-w-7xl"
    @submit="formRef?.submit()"
    :submit-label="isNew ? 'Create' : 'Save Changes'"
  >
    <UForm
      :schema="serviceBodySchema"
      :state="formState"
      @submit="onSubmit"
      ref="form"
      data-cy="service-form"
      class="grid grid-cols-1 lg:grid-cols-2 lg:gap-6"
    >
      <FormError :message="formError" class="col-span-1 lg:col-span-2" />

      <!-- Left column: form fields -->
      <div class="flex flex-col gap-4">
        <UFormField name="vehicleId" label="Vehicle" required>
          <VehicleSelect
            :disabled="!isNew"
            v-model:value="formState.vehicleId"
            placeholder="Select a vehicle"
            class="w-full"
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
            <AppNumberInput
              v-model="formState.odometer"
              :placeholder="odometer ? odometer.toLocaleString() : '0'"
              :min="0"
              class="w-full"
            >
              <template #trailing>
                <span class="text-muted">{{ odometerUnit }}</span>
              </template>
            </AppNumberInput>
          </UFormField>
        </div>

        <div class="gaps-md grid sm:grid-cols-2">
          <UFormField name="serviceProvider" label="Service provider">
            <UInput
              v-model="formState.serviceProvider"
              :leadingIcon="AppIcons.location"
              type="text"
              placeholder="Service provider name"
              :maxlength="255"
              class="w-full [&_svg]:size-5"
            />
          </UFormField>

          <UFormField name="costTotal" label="Total cost">
            <AppNumberInput
              v-model="formState.costTotal"
              placeholder="0.00"
              aria-label="Total cost"
              :precision="2"
              :step="0.01"
              :min="0.0"
              class="w-full"
            >
              <template #trailing>
                {{ currencySymbol }}
              </template>
            </AppNumberInput>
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
      <UButton
        type="submit"
        color="primary"
        variant="solid"
        @click="formRef?.submit()"
        loadingAuto
        :label="isNew ? 'Create Service' : 'Save Changes'"
        size="lg"
      />
    </template>
  </ResponsiveFormDialog>
</template>
