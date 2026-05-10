<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import VehicleSelect from "@/components/forms/VehicleSelect.vue";
import FormError from "@/components/forms/FormError.vue";
import Icon from "@/components/icons/Icon.vue";

import { useModalStore } from "@/stores/modal";
import { type RefillFormValues, RefillSchema, type RefillSchemaOutput, type TRefillForClient } from "@repo/validation";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { useCurrentUser } from "@/lib/composables/useCurrentUser";
import { useRefillCreate } from "@/lib/queries/refills/refill-mutations";
import { formatDateTime } from "@/lib/utils";

import { computed, reactive, ref, useTemplateRef, watch } from "vue";
import { AxiosError } from "axios";
import type { FormSubmitEvent } from "@nuxt/ui";
import AppDateTimeInput from "@/components/forms/AppDateTimeInput.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useVehicleInfoById } from "@/lib/composables/useVehicles.ts";
import { type RefillMode, useRefillPreferencesStore } from "@/stores/refillPreferences.ts";
import { useRefillCostCalculations } from "@/modals/refill/composables/useRefillCostCalculations.ts";
import RefillModalSuccess from "@/modals/refill/components/RefillModalSuccess.vue";

const { currentVehicleId } = useCurrentVehicle();
const { currencySymbol, preferredVolumeUnit } = useCurrentUser();
const { mutateAsync: createRefill } = useRefillCreate();

const modalStore = useModalStore();
const isModalOpen = computed(() => modalStore.isOpen && modalStore.type === "createRefill");
const handleClose = () => modalStore.onClose();

const successData = ref<TRefillForClient | null>(null);
const preferenceStore = useRefillPreferencesStore();
const tripValue = ref<number | undefined>(undefined);

//  Form values
const initialValues = (): RefillFormValues => ({
  fullRefill: true,
  skippedRefill: false,
  fuelAmount: undefined,
  pricePerUnit: undefined,
  costTotal: undefined,
  notes: undefined,
  date: new Date(),
  vehicleId: currentVehicleId.value ?? "",
  odometer: undefined,
});
const formEl = useTemplateRef("form");
const formState = reactive<RefillFormValues>(initialValues());
const formError = ref<string | null>(null);

// Selected Vehicle info
const { lastRefillOdometer, odometerUnit } = useVehicleInfoById(computed(() => formState.vehicleId));

// Cost calculations
const { handleFuelAmountChange, handleCostTotalChange, handlePricePerUnitChange } =
  useRefillCostCalculations(formState);

async function onSubmit(event: FormSubmitEvent<RefillSchemaOutput>) {
  formError.value = null;
  try {
    successData.value = await createRefill(event.data);
  } catch (error) {
    const data = (error as AxiosError<{ message?: string; field?: string }>).response?.data;
    if (data?.field === "odometer") {
      formEl.value?.setErrors([{ name: "odometer", message: data.message ?? "Invalid odometer value" }]);
    }
    formError.value = data?.message || "Something went wrong. Please try again.";
  }
}

const odometerPlaceholder = computed(() => {
  if (!lastRefillOdometer.value) return "0";
  return String(lastRefillOdometer.value);
});

const dialogTitle = computed(() => (successData.value ? "Refill logged" : "New Refill"));
const dialogDescription = computed(() =>
  successData.value ? `Recorded ${formatDateTime(successData.value.date)}` : "Log a fuel refill for your vehicle.",
);

const isMobile = useIsMobile();

function switchInputMode(mode: RefillMode) {
  preferenceStore.setOdometerInputMode(mode);
  tripValue.value = undefined;
  formState.odometer = undefined;
}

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
// Re-runs whenever trip changes, vehicle changes (lastRefillOdometer updates),
// or the user switches to trip mode. Odometer-mode edits are left untouched.
watch([tripValue, lastRefillOdometer, () => preferenceStore.odometerInputMode], ([trip, baseline, inputMode]) => {
  if (inputMode !== "trip") return;
  if (trip === undefined || isNaN(trip)) {
    formState.odometer = undefined;
    return;
  }
  formState.odometer = Number(baseline ?? 0) + Number(trip);
});

watch(isModalOpen, (open) => {
  if (!open) return;
  formError.value = null;
  successData.value = null;
  Object.assign(formState, initialValues());
  tripValue.value = undefined;
  formEl.value?.clear();
});
</script>

<template>
  <ResponsiveFormDialog
    :open="isModalOpen"
    @close="handleClose"
    :title="dialogTitle"
    :description="dialogDescription"
    icon="refill"
    iconType="refill"
    content-class="max-w-xl"
    key="CreateRefillModal"
  >
    <AnimatedSize>
      <Transition name="fade">
        <!-- ============== SUCCESS / CONFIRMATION VIEW ============== -->
        <RefillModalSuccess :refill="successData" v-if="successData" />

        <!-- ============== FORM VIEW ============== -->
        <UForm
          v-else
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
              :value="formState.vehicleId"
              @valueChange="(value) => (formState.vehicleId = value)"
              placeholder="Select a vehicle"
            />
          </UFormField>

          <!-- Date & Odometer -->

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
            <UFormField
              name="odometer"
              :label="preferenceStore.odometerInputMode === 'odometer' ? 'Odometer' : 'Trip odometer'"
              :hint="tripHintMessage"
              required
            >
              <UFieldGroup class="w-full" size="xl">
                <UInputNumber
                  v-if="preferenceStore.odometerInputMode === 'odometer'"
                  v-model="formState.odometer"
                  :placeholder="odometerPlaceholder"
                  :min="0"
                  :increment="false"
                  :decrement="false"
                  class="flex-1"
                />

                <UInput
                  v-else
                  v-model="tripValue"
                  type="number"
                  step="1"
                  :min="0"
                  placeholder="Trip value"
                  class="flex-1"
                />

                <UDropdownMenu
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
                  <UButton color="neutral" variant="outline" icon="i-lucide-chevron-down" square />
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
      </Transition>
    </AnimatedSize>

    <template #footer>
      <UButton
        color="neutral"
        size="lg"
        v-if="successData"
        type="button"
        variant="outline"
        @click="handleClose"
        data-cy="close-refill-success-btn"
      >
        Close
      </UButton>
      <UButton
        v-else
        type="button"
        @click="formEl?.submit()"
        loadingAuto
        data-cy="submit-refill-btn"
        label="Create refill"
      />
    </template>
  </ResponsiveFormDialog>
</template>
