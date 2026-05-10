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

const { currentVehicleId } = useCurrentVehicle();
const { currencySymbol, preferredVolumeUnit } = useCurrentUser();
const { mutateAsync: createRefill } = useRefillCreate();

const modalStore = useModalStore();
const isModalOpen = computed(() => modalStore.isOpen && modalStore.type === "createRefill");
const handleClose = () => modalStore.onClose();

const successData = ref<TRefillForClient | null>(null);
const preferenceStore = useRefillPreferencesStore();
const tripValue = ref<number | undefined>(undefined);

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

const { lastRefillOdometer, odometerUnit } = useVehicleInfoById(computed(() => formState.vehicleId));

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

const handleFuelAmountChange = (value: number) => {
  const fuelAmount = value;
  formState.fuelAmount = fuelAmount;
  const pricePerUnit = Number(formState.pricePerUnit);
  if (!isNaN(fuelAmount) && pricePerUnit) {
    formState.costTotal = parseFloat((fuelAmount * pricePerUnit).toFixed(2));
  }
};

const handlePricePerUnitChange = (value: number) => {
  const pricePerUnit = value;
  formState.pricePerUnit = isNaN(pricePerUnit) ? undefined : pricePerUnit;
  const fuelAmount = Number(formState.fuelAmount);
  if (!isNaN(pricePerUnit) && fuelAmount) {
    formState.costTotal = parseFloat((fuelAmount * pricePerUnit).toFixed(2));
  }
};

const handleCostTotalChange = (value: number) => {
  const totalCost = value;
  formState.costTotal = isNaN(totalCost) ? undefined : totalCost;
  const fuelAmount = Number(formState.fuelAmount);
  if (!isNaN(totalCost) && fuelAmount && fuelAmount > 0) {
    formState.pricePerUnit = parseFloat((totalCost / fuelAmount).toFixed(3));
  }
};

const odometerPlaceholder = computed(() => {
  if (!lastRefillOdometer.value) return "0";
  return String(lastRefillOdometer.value);
});

const dialogTitle = computed(() => (successData.value ? "Refill logged" : "New Refill"));
const dialogDescription = computed(() =>
  successData.value ? `Recorded ${formatDateTime(successData.value.date)}` : "Log a fuel refill for your vehicle.",
);

const hasConsumption = computed(() => !!successData.value?.consumption && successData.value.consumption.value > 0);

const consumptionContextMessage = computed(() => {
  if (!successData.value) return "";
  if (successData.value.skippedRefill)
    return "Marked as missed previous refill — consumption resumes after your next full fill.";
  if (!successData.value.fullRefill)
    return "Partial fill recorded. Consumption is calculated only between full refills.";
  return "First full refill on record — consumption will start tracking from your next full fill.";
});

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
        <section v-if="successData" class="refill-success gaps-md flex flex-col" data-cy="refill-success-view">
          <!-- Confirmation marker -->
          <div class="refill-success__row flex items-center gap-2.5">
            <span
              class="bg-refill/10 text-refill ring-refill/12 inline-flex size-7 items-center justify-center rounded-full ring-1"
            >
              <Icon name="check" class="size-4" />
            </span>
            <span class="text-toned text-sm font-medium tracking-tight">Logged successfully</span>
          </div>

          <!-- Hero: Consumption (when present) -->
          <div
            v-if="hasConsumption"
            class="refill-success__row border-refill/25 bg-refill/6 relative overflow-hidden rounded-lg border px-4 py-4"
          >
            <span
              class="text-refill/80 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] uppercase"
            >
              <Icon name="droplets" class="size-3.5" />
              Average consumption
            </span>
            <div class="text-refill mt-1.5 flex items-baseline gap-1.5 leading-none tracking-tight">
              <span class="text-3xl font-semibold tabular-nums sm:text-4xl">
                {{ successData.consumption?.value }}
              </span>
              <span class="text-refill/70 text-sm font-medium">{{ successData.consumption?.unit }}</span>
            </div>
            <span
              aria-hidden="true"
              class="bg-refill/8 pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full blur-2xl"
            />
          </div>

          <!-- Contextual line when no consumption -->
          <div
            v-else
            class="refill-success__row bg-elevated/60 border-border text-muted-foreground rounded-md border px-3 py-2.5 text-xs leading-relaxed"
          >
            {{ consumptionContextMessage }}
          </div>

          <!-- Stats grid -->
          <div class="refill-success__row bg-elevated/50 divide-border grid grid-cols-2 gap-3 divide-x rounded-lg p-4">
            <div class="flex flex-col gap-1">
              <span class="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">Volume</span>
              <span
                class="text-foreground inline-flex items-baseline gap-1.5 text-lg leading-none font-medium tracking-tight"
              >
                {{ successData.fuelVolume.value }}
                <span class="text-muted-foreground text-xs font-medium">{{ successData.fuelVolume.unit }}</span>
              </span>
            </div>
            <div v-if="successData.costTotal != null" class="border-border flex flex-col gap-1 pl-4">
              <span class="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">Total cost</span>
              <span class="text-foreground text-lg leading-none font-semibold tracking-tight">
                {{ successData.costTotal.toFixed(2) }} {{ currencySymbol }}
              </span>
            </div>
            <div v-else class="border-border flex flex-col gap-1 pl-4">
              <span class="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">Odometer</span>
              <span
                class="text-foreground inline-flex items-baseline gap-1.5 text-lg leading-none font-medium tracking-tight"
              >
                {{ successData.odometer.value.toLocaleString() }}
                <span class="text-muted-foreground text-xs font-medium">{{ successData.odometer.unit }}</span>
              </span>
            </div>
          </div>

          <!-- Secondary tiles -->
          <div v-if="successData.costTotal != null" class="refill-success__row flex flex-wrap gap-2">
            <div class="border-border flex min-w-fit flex-1 shrink-0 flex-col gap-1 rounded-md border px-3 py-2.5">
              <span
                class="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-medium tracking-wide uppercase"
              >
                <Icon name="odoDistance" class="size-3.5" />
                Odometer
              </span>
              <span class="text-foreground inline-flex items-baseline gap-1 text-sm font-semibold tracking-tight">
                {{ successData.odometer.value.toLocaleString() }}
                <span class="text-muted-foreground text-xs font-medium">{{ successData.odometer.unit }}</span>
              </span>
            </div>
            <div
              v-if="successData.pricePerUnit != null"
              class="border-border flex min-w-fit flex-1 shrink-0 flex-col gap-1 rounded-md border px-3 py-2.5"
            >
              <span
                class="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-medium tracking-wide uppercase"
              >
                <Icon name="billing" class="size-3.5" />
                Unit price
              </span>
              <span class="text-foreground inline-flex items-baseline gap-1 text-sm font-semibold tracking-tight">
                {{ successData.pricePerUnit.toFixed(3) }} {{ currencySymbol }}
                <span class="text-muted-foreground text-xs font-medium">/ {{ successData.fuelVolume.unit }}</span>
              </span>
            </div>
          </div>
        </section>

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

<style scoped>
.refill-success__row {
  opacity: 0;
  transform: translateY(6px);
  animation: refill-success-rise 360ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.refill-success__row:nth-child(1) {
  animation-delay: 40ms;
}
.refill-success__row:nth-child(2) {
  animation-delay: 110ms;
}
.refill-success__row:nth-child(3) {
  animation-delay: 180ms;
}
.refill-success__row:nth-child(4) {
  animation-delay: 240ms;
}

@keyframes refill-success-rise {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .refill-success__row {
    animation: none;
    opacity: 1;
    transform: none;
  }
}
</style>
