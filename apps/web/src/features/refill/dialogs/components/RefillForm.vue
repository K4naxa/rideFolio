<script setup lang="ts">
import FormError from "@/components/forms/FormError.vue";
import AppDateTimeInput from "@/components/forms/AppDateTimeInput.vue";
import VehicleSelect from "@/components/vehicle-select/VehicleSelect.vue";
import { type RefillFormValues, RefillSchema, type RefillSchemaOutput, type TRefillForClient } from "@repo/validation";
import { useRefillCostCalculations } from "@/features/refill/composables/useRefillCostCalculations.ts";
import { type RefillMode, useRefillPreferencesStore } from "@/features/refill/stores/refillPreferences.ts";
import { computed, reactive, ref, useTemplateRef, watch } from "vue";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import type { FormSubmitEvent } from "@nuxt/ui";
import { applyServerError } from "@/lib/api.ts";
import { useRefillCreate, useRefillEdit } from "@/features/refill/queries/refill-mutations.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import AppNumberInput from "@/components/forms/AppNumberInput.vue";

const props = defineProps<{
  initialRefill?: TRefillForClient;
  mode: "create" | "edit";
}>();

const emit = defineEmits<{
  (e: "success", data: TRefillForClient): void;
}>();

const { mutateAsync: createRefill } = useRefillCreate();
const { mutateAsync: updateRefill } = useRefillEdit();

const { currentVehicleId } = useCurrentVehicle();

const preferenceStore = useRefillPreferencesStore();
const tripValue = ref<number | undefined>(undefined);

// Selected Vehicle info
const { currencySymbol, preferredVolumeUnit } = useUserPreferences();
const { lastRefillOdometer, odometerUnit } = useVehicleDisplay(computed(() => formState.vehicleId));

//  Map initial values dynamically
const buildInitialValues = (refill?: TRefillForClient): RefillFormValues => ({
  fullRefill: refill?.fullRefill ?? true,
  skippedRefill: refill?.skippedRefill ?? false,
  fuelAmount: refill?.fuelVolume?.value ?? undefined,
  pricePerUnit: refill?.pricePerUnit ?? undefined,
  costTotal: refill?.costTotal ?? undefined,
  notes: refill?.notes ?? undefined,
  date: refill?.date ? new Date(refill.date) : new Date(),
  vehicleId: refill?.vehicleId ?? currentVehicleId.value ?? "",
  odometer: refill?.odometer?.value ?? undefined,
});

const formEl = useTemplateRef("form");
const formState = reactive<RefillFormValues>(buildInitialValues(props.initialRefill));
const formError = ref<string | null>(null);

async function onSubmit(event: FormSubmitEvent<RefillSchemaOutput>) {
  formError.value = null;
  try {
    const successData =
      props.mode === "edit" && props.initialRefill?.id
        ? await updateRefill({ refillId: props.initialRefill.id, data: event.data })
        : await createRefill(event.data);

    emit("success", successData);
  } catch (error) {
    applyServerError(error, formEl, formError);
  }
}

// Cost calculations
const { handleFuelAmountChange, handleCostTotalChange, handlePricePerUnitChange } =
  useRefillCostCalculations(formState);

const odometerPlaceholder = computed(() => {
  // Always use the existing odometer value as placeholder if available
  if (props.initialRefill?.odometer?.value !== undefined) return String(props.initialRefill.odometer.value);
  // Return the last known refill odometer value
  return String(lastRefillOdometer.value ?? 0);
});
function switchInputMode(mode: RefillMode) {
  preferenceStore.setOdometerInputMode(mode);
  tripValue.value = undefined;
  formState.odometer = undefined;
}

const isMobile = useIsMobile();

//  Trip hint message to show the actual odometer value underneath.
const tripHintMessage = computed(() => {
  if (preferenceStore.odometerInputMode === "odometer") return undefined;
  else {
    const odometer = formState.odometer;
    if (odometer === undefined) return undefined;
    return `${odometer.toLocaleString()} ${odometerUnit.value ?? ""}`;
  }
});

// Derive odometer from trip value + the selected vehicle's last refill odometer.
// Re-runs whenever a trip changes, the vehicle changes (lastRefillOdometer updates),
// or the user switches to trip mode. Odometer-mode edits are left untouched.
watch([tripValue, lastRefillOdometer, () => preferenceStore.odometerInputMode], ([trip, baseline, inputMode]) => {
  if (inputMode !== "trip") return;
  if (trip === undefined || isNaN(trip)) {
    formState.odometer = undefined;
    return;
  }
  formState.odometer = Number(baseline ?? 0) + Number(trip);
});

defineExpose({
  submit: () => formEl.value?.submit(),
});
</script>

<template>
  <UForm
    ref="form"
    :schema="RefillSchema"
    :state="formState"
    @submit="onSubmit"
    data-cy="refill-form"
    class="gaps-sm flex flex-col"
  >
    <FormError :message="formError" />

    <!-- Vehicle -->
    <UFormField name="vehicleId" label="Vehicle" required>
      <VehicleSelect
        :disabled="mode === 'edit'"
        :value="formState.vehicleId"
        @valueChange="(value) => (formState.vehicleId = value)"
        placeholder="Select a vehicle"
      />
    </UFormField>

    <!-- Date & Odometer -->

    <div class="gaps-sm grid sm:grid-cols-2">
      <UFormField name="date" label="Date" required>
        <AppDateTimeInput v-model="formState.date" class="w-full" preventDeselect disableFuture data-cy="date-input" />
      </UFormField>
      <UFormField
        name="odometer"
        :label="preferenceStore.odometerInputMode === 'odometer' ? 'Odometer' : 'Trip odometer'"
        :hint="tripHintMessage"
        required
      >
        <UFieldGroup class="w-full" size="xl">
          <AppNumberInput
            v-if="mode === 'edit' || preferenceStore.odometerInputMode === 'odometer'"
            v-model="formState.odometer"
            :placeholder="odometerPlaceholder"
            class="flex-1"
            data-cy="odometer-input"
          >
            <template #trailing>
              <span class="text-muted">{{ odometerUnit }}</span>
            </template>
          </AppNumberInput>

          <AppNumberInput v-else v-model="tripValue" placeholder="Trip value" class="flex-1" data-cy="trip-input">
            <template #trailing>
              <span class="text-muted"> {{ odometerUnit }}</span>
            </template>
          </AppNumberInput>

          <UDropdownMenu
            v-if="mode === 'create'"
            :items="[
              {
                label: 'Odometer',
                active: preferenceStore.odometerInputMode === 'odometer',
                onSelect: () => switchInputMode('odometer'),
              },
              {
                label: 'trip',
                active: preferenceStore.odometerInputMode === 'trip',
                onSelect: () => switchInputMode('trip'),
              },
            ]"
          >
            <UButton color="neutral" variant="outline" :icon="AppIcons.chevronDown" square />
          </UDropdownMenu>
        </UFieldGroup>
      </UFormField>
    </div>

    <!-- Fill Type -->
    <div class="gaps-md grid grid-cols-1 sm:grid-cols-2">
      <UFormField name="fullRefill" label="Fill type">
        <PillTabs
          :items="[
            { label: 'Full', value: true },
            { label: 'Partial', value: false },
          ]"
          v-model="formState.fullRefill"
          grow
        />
      </UFormField>

      <UFormField name="skippedRefill" :label="!isMobile ? 'Missed previous refill' : undefined">
        <USwitch
          v-if="!isMobile"
          v-model="formState.skippedRefill"
          data-cy="skipped-refill-switch"
          color="primary"
          class="w-full rounded-md border p-2.5"
          :label="formState.skippedRefill ? 'Yes' : 'No'"
          :ui="{ root: 'flex-row-reverse justify-between', wrapper: 'ms-0 me-2' }"
        >
        </USwitch>

        <USwitch
          v-else
          v-model="formState.skippedRefill"
          data-cy="skipped-refill-switch"
          color="primary"
          class="border-border w-full rounded-md border p-2.5"
          label="Missed previous refill"
          description="Consumption resumes after your next full refill."
          size="lg"
          :ui="{ root: 'flex-row-reverse justify-between items-center', wrapper: 'ms-0 me-2' }"
        >
        </USwitch>
      </UFormField>
    </div>

    <!-- Cost breakdown -->
    <div class="">
      <div class="mb-1.5 flex items-center justify-between">
        <span class="text-muted text-xs font-medium">Cost & Amount</span>
        <UBadge color="success" variant="subtle" size="sm">Auto-calculates</UBadge>
      </div>
      <div class="grid grid-cols-2 gap-2.5 md:grid-cols-3">
        <UFormField name="fuelAmount" required class="col-span-2 md:col-span-1">
          <AppNumberInput
            :model-value="formState.fuelAmount"
            @update:model-value="handleFuelAmountChange"
            aria-label="Amount"
            placeholder="0.00"
            class="w-full"
            data-cy="fuel-amount-input"
            size="xl"
            :ui="{
              base: 'pl-18 pr-8 text-end font-medium ',
              leading: 'pointer-events-none font-medium',
              trailing: 'pointer-events-none text-muted',
            }"
          >
            <template #leading>
              <span class="text-muted font-medium"> Amount <span class="text-error!">*</span></span>
            </template>
            <template #trailing>
              {{ preferredVolumeUnit }}
            </template>
          </AppNumberInput>
        </UFormField>

        <UFormField name="pricePerUnit">
          <AppNumberInput
            :model-value="formState.pricePerUnit"
            @update:model-value="handlePricePerUnitChange"
            aria-label="Unit price"
            placeholder="0.000"
            class="w-full"
            data-cy="price-per-unit-input"
            :ui="{
              base: 'pl-12 pr-8 text-end font-medium',
              leading: 'pointer-events-none font-medium',
              trailing: 'pointer-events-none text-muted',
            }"
          >
            <template #leading>
              <span class="text-muted font-medium">Unit</span>
            </template>
            <template #trailing>
              {{ currencySymbol }}
            </template>
          </AppNumberInput>
        </UFormField>

        <UFormField name="costTotal">
          <AppNumberInput
            :model-value="formState.costTotal"
            @update:model-value="handleCostTotalChange"
            aria-label="Total cost"
            placeholder="0.00"
            class="w-full"
            data-cy="total-cost-input"
            :ui="{
              base: 'pl-12 pr-8 text-end font-medium',
              leading: 'pointer-events-none font-medium',
              trailing: 'pointer-events-none text-muted',
            }"
          >
            <template #leading>
              <span class="text-muted font-medium">Total</span>
            </template>
            <template #trailing>
              {{ currencySymbol }}
            </template>
          </AppNumberInput>
        </UFormField>
      </div>
    </div>

    <UFormField name="notes" label="Notes">
      <UTextarea
        :tabindex="-1"
        v-model="formState.notes"
        placeholder="Optional notes about this refill…"
        autoresize
        class="w-full"
        data-cy="notes-input"
      />
    </UFormField>

    <button type="submit" class="hidden" />
  </UForm>
</template>
