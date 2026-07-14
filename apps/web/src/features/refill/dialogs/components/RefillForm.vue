<script setup lang="ts">
import FormError from "@/components/forms/FormError.vue";
import AppDateTimeInput from "@/components/forms/AppDateTimeInput.vue";
import VehicleSelect from "@/components/vehicle-select/VehicleSelect.vue";
import Icon from "@/components/icons/Icon.vue";
import { type RefillFormValues, RefillSchema, type RefillSchemaOutput, type TRefillForClient } from "@repo/validation";
import { useRefillCostCalculations } from "@/features/refill/composables/useRefillCostCalculations.ts";
import { type RefillMode, useRefillPreferencesStore } from "@/features/refill/stores/refillPreferences.ts";
import { computed, reactive, ref, useTemplateRef, watch } from "vue";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useVehicleInfoById } from "@/lib/composables/useVehicles.ts";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import type { FormSubmitEvent } from "@nuxt/ui";
import { applyServerError } from "@/lib/api.ts";
import { useRefillCreate, useRefillEdit } from "@/features/refill/queries/refill-mutations.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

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
const { currencySymbol, preferredVolumeUnit } = useCurrentUser();
const { lastRefillOdometer, odometerUnit } = useVehicleInfoById(computed(() => formState.vehicleId));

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
    class="gaps-md flex flex-col"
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

    <div class="gaps-md grid sm:grid-cols-2">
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
          <UInputNumber
            v-if="mode === 'edit' || preferenceStore.odometerInputMode === 'odometer'"
            v-model="formState.odometer"
            :placeholder="odometerPlaceholder"
            :min="0"
            :increment="false"
            :decrement="false"
            class="flex-1"
          />

          <UInput v-else v-model="tripValue" type="number" step="1" :min="0" placeholder="Trip value" class="flex-1" />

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
    <div class="gaps-sm sm:gaps-md grid grid-cols-1 sm:grid-cols-2">
      <UFormField name="fullRefill">
        <USwitch
          v-model="formState.fullRefill"
          data-cy="full-refill-switch"
          label="Full refill"
          class="border-accented w-full rounded border p-2.5"
        />
      </UFormField>

      <UFormField name="skippedRefill">
        <USwitch
          v-model="formState.skippedRefill"
          data-cy="skipped-refill-switch"
          label="Missed previous refill"
          class="border-accented w-full rounded border p-2.5"
        >
          <template v-if="isMobile" #description>
            Consumption calculations will resume after your next full refill.
          </template>
          <template #label>
            <span class="flex items-center gap-2">
              Missed previous refill
              <UTooltip
                :tabindex="-1"
                v-if="!isMobile"
                text="Consumption calculations will resume after your next full refill."
              >
                <Icon name="help" class="text-muted size-4" />
              </UTooltip>
            </span>
          </template>
        </USwitch>
      </UFormField>
    </div>

    <!-- Cost breakdown -->
    <div class="grid grid-cols-2 gap-3 md:grid-cols-3">
      <UFormField name="fuelAmount" label="Amount" required class="col-span-2 md:col-span-1">
        <UInput
          :model-value="formState.fuelAmount"
          @update:model-value="handleFuelAmountChange"
          type="number"
          step="0.01"
          placeholder="0.00"
          class="w-full"
          data-cy="fuel-amount-input"
        >
          <template #trailing>
            {{ preferredVolumeUnit }}
          </template>
        </UInput>
      </UFormField>

      <UFormField name="pricePerUnit" label="Unit price">
        <UInput
          :model-value="formState.pricePerUnit"
          @update:model-value="handlePricePerUnitChange"
          type="number"
          step="0.001"
          placeholder="0.000"
          class="w-full"
          data-cy="price-per-unit-input"
        >
          <template #trailing>
            {{ currencySymbol }}
          </template>
        </UInput>
      </UFormField>

      <UFormField name="costTotal" label="Total cost">
        <UInput
          :model-value="formState.costTotal"
          @update:model-value="handleCostTotalChange"
          type="number"
          step="0.01"
          placeholder="0.00"
          class="w-full"
          data-cy="total-cost-input"
        >
          <template #trailing>
            {{ currencySymbol }}
          </template>
        </UInput>
      </UFormField>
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
