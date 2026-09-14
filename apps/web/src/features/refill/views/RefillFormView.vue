<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { refillSchema, type Refill, type RefillInput, type RefillOutput } from "@repo/validation";
import { computed, ref, useTemplateRef, watch } from "vue";
import { useResponsiveFormNavigation } from "@/lib/composables/useResponsiveFormNavigation";
import { useRouter } from "vue-router";
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import RefillDeleteDialog from "@/features/refill/dialogs/components/RefillDeleteDialog.vue";
import RefillModalSuccess from "@/features/refill/dialogs/components/RefillModalSuccess.vue";
import { useRefill } from "@/features/refill/queries/refill-queries";
import FormError from "@/components/forms/FormError.vue";
import VehicleSelect from "@/components/vehicle-select/VehicleSelect.vue";
import AppDateInput from "@/components/forms/AppDateInput.vue";
import AppTimeInput from "@/components/forms/AppTimeInput.vue";
import AppNumberInput from "@/components/forms/AppNumberInput.vue";
import PillTabs from "@/components/ui/PillTabs.vue";
import ResponsiveTooltip from "@/components/ResponsiveTooltip.vue";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { useRecordForm } from "@/lib/composables/useRecordForm";
import { useRefillCreate, useRefillEdit } from "../queries/refill-mutations";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import { applyServerError } from "@/lib/api";
import { useRefillPreferencesStore, type RefillMode } from "../stores/refillPreferences";
import { useRefillCostCalculations } from "../composables/useRefillCostCalculations";
import { useEagerValidation } from "@/lib/composables/useEagerValidation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { AppIcons } from "@/assets/AppIcons";

const router = useRouter();

// The ID of the refill to edit passed via url props.
const props = defineProps<{ id?: string }>();
const { data: editableRefill } = useRefill(computed(() => props.id));
const { currentVehicleId } = useCurrentVehicle();
const { currencySymbol, preferredVolumeUnit } = useUserPreferences();
const { lastRefillOdometer, odometerUnit } = useVehicleDisplay(computed(() => formState.vehicleId));

const { mutateAsync: createRefill } = useRefillCreate();
const { mutateAsync: updateRefill } = useRefillEdit();

// navigation utility to help with handling route based forms
const { goBack } = useResponsiveFormNavigation(router);

// Form
const formError = ref<string | null>(null);
const formRef = useTemplateRef("form");
const { formState, isNew } = useRecordForm<Refill, Partial<RefillInput>>({
  id: computed(() => props.id),
  record: editableRefill,
  defaults: () => ({
    vehicleId: currentVehicleId.value ?? undefined,
    date: new Date(),
    fullRefill: true,
    skippedRefill: false,
    fuelAmount: undefined,
    pricePerUnit: undefined,
    costTotal: undefined,
    notes: undefined,
    odometer: undefined,
  }),
  toFormState: (refill) => ({
    fullRefill: refill.fullRefill ?? true,
    skippedRefill: refill.skippedRefill ?? false,
    fuelAmount: refill.fuelVolume?.value ?? undefined,
    pricePerUnit: refill.pricePerUnit ?? undefined,
    costTotal: refill.costTotal ?? undefined,
    notes: refill.notes ?? undefined,
    date: refill.date,
    vehicleId: refill.vehicleId,
    odometer: refill?.odometer.value,
  }),
});

// Ref to track whether we want to render delete modal or not
const isDeleteModalOpen = ref(false);

// SuccessData is seeded when a submit has completed successfully and switches the view to show user the refill report
const successData = ref<Refill | null>(null);

async function onSubmit(event: FormSubmitEvent<RefillOutput>) {
  formError.value = null;

  try {
    successData.value = isNew.value
      ? await createRefill(event.data)
      : await updateRefill({ refillId: editableRefill.value?.id, data: event.data });
  } catch (error) {
    applyServerError(error, formRef, formError);
  }
}

// Cost calculations
const { handleFuelAmountChange, handleCostTotalChange, handlePricePerUnitChange } =
  useRefillCostCalculations(formState);

// Quiet until a submit fails — without this, UForm's default validate-on
// (input/blur/change) lights up untouched fields the moment they're tabbed
// through, before the user has asked to submit anything.
const { validateOn, onValidationError } = useEagerValidation();

// Trip / Odometer input mode
const preferenceStore = useRefillPreferencesStore();
const tripValue = ref<number | undefined>(undefined);
function switchInputMode(mode: RefillMode) {
  preferenceStore.setOdometerInputMode(mode);
  tripValue.value = undefined;
  formState.odometer = undefined;
}

const odometerHint = computed<{ label: string; class: string } | undefined>(() => {
  if (!isNew.value) return undefined;
  const odometer = formState.odometer;
  if (odometer === undefined || Number.isNaN(odometer)) return undefined;
  const unit = odometerUnit.value ?? "";

  if (preferenceStore.odometerInputMode === "trip")
    return { label: `${odometer.toLocaleString()} ${unit}`.trim(), class: "text-muted" };

  const baseline = lastRefillOdometer.value;
  if (baseline === null || baseline === undefined) return undefined;

  const delta = odometer - baseline;
  return {
    label: `${delta > 0 ? "+" : ""}${delta.toLocaleString()} ${unit}`.trim(),
    // A reading that did not advance past the last refill is either a typo or
    // an out-of-order entry — either way not something to render as normal.
    class: delta > 0 ? "text-success" : "text-error",
  };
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
</script>

<template>
  <ResponsiveFormDialog
    :open="true"
    @close="goBack()"
    :title="isNew ? 'New refill' : 'Edit refill'"
    eyebrow="Refill"
    :submit-label="isNew ? 'Create' : 'Save'"
    content-class="max-w-xl"
    key="CreateRefillModal"
    :hide-footer="!!successData"
    :bleed="!!successData"
    submit-data-cy="submit-refill-btn"
    @submit="formRef?.submit()"
  >
    <template #actions>
      <UButton
        variant="ghost"
        v-if="!isNew && !successData"
        square
        color="error"
        aria-label="Delete refill"
        @click="isDeleteModalOpen = true"
      >
        <Icon name="trash" class="size-4" />
      </UButton>
    </template>

    <Transition name="fade">
      <!-- ============== SUCCESS / CONFIRMATION VIEW ============== -->
      <RefillModalSuccess :isNew="isNew" :refill="successData" v-if="successData" @close="goBack" />

      <!-- ============== FORM VIEW ============== -->
      <UForm
        ref="form"
        v-else
        :schema="refillSchema"
        :state="formState"
        :validate-on="validateOn"
        @submit="onSubmit"
        @error="onValidationError"
        data-cy="refill-form"
        class="gaps-sm flex flex-col"
      >
        <FormError :message="formError" />

        <!-- Vehicle -->
        <UFormField name="vehicleId" label="Vehicle" required>
          <VehicleSelect
            :disabled="!isNew"
            :value="formState.vehicleId"
            @valueChange="(value) => (formState.vehicleId = value)"
            placeholder="Select a vehicle"
          />
        </UFormField>

        <!-- Date & Odometer -->

        <div class="gaps-sm grid sm:grid-cols-2">
          <UFormField name="date" label="Date" required>
            <AppDateInput v-model="formState.date" class="w-full" preventDeselect disableFuture data-cy="date-input" />
          </UFormField>
          <UFormField name="date" label="Time" required>
            <AppTimeInput v-model="formState.date" class="w-full" preventDeselect disableFuture data-cy="time-input" />
          </UFormField>
        </div>

        <!-- Fill Type -->
        <div class="gaps-md grid grid-cols-1 lg:grid-cols-2">
          <UFormField
            name="odometer"
            :label="preferenceStore.odometerInputMode === 'odometer' ? 'Odometer' : 'Trip odometer'"
            required
            :ui="{
              labelWrapper: 'relative pe-20',
              hint: 'absolute inset-e-0 top-1/2 -translate-y-1/2 leading-none',
            }"
          >
            <!-- Taken out of flow, like the skipped-refill hint below: the hint
             appears the moment a reading is typed, and a mono glyph box is
             taller than the label's, so in flow it would grow the label row and
             shove the whole field down past its neighbour. Absolute keeps the
             row's height the label's alone, filled or empty. -->
            <template v-if="odometerHint" #hint>
              <span :class="odometerHint.class" class="font-mono text-xs font-medium tabular-nums">{{
                odometerHint.label
              }}</span>
            </template>
            <UFieldGroup class="w-full" size="xl">
              <AppNumberInput
                v-if="!isNew || preferenceStore.odometerInputMode === 'odometer'"
                v-model="formState.odometer"
                :placeholder="
                  editableRefill?.odometer?.value?.toLocaleString() || lastRefillOdometer?.toLocaleString() || '0'
                "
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
                v-if="isNew"
                :items="[
                  {
                    label: 'Odometer',
                    active: preferenceStore.odometerInputMode === 'odometer',
                    onSelect: () => switchInputMode('odometer'),
                  },
                  {
                    label: 'Trip',
                    active: preferenceStore.odometerInputMode === 'trip',
                    onSelect: () => switchInputMode('trip'),
                  },
                ]"
              >
                <UButton
                  color="neutral"
                  variant="subtle"
                  class="border bg-elevated"
                  aria-label="Switch odometer input mode"
                  :icon="AppIcons.chevronDown"
                  square
                />
              </UDropdownMenu>
            </UFieldGroup>
          </UFormField>

          <UFormField
            name="skippedRefill"
            label="Missed previous refill"
            :ui="{
              labelWrapper: 'relative pe-6',
              hint: 'absolute inset-e-0 top-1/2 -translate-y-3/5 leading-none',
            }"
          >
            <template #hint>
              <ResponsiveTooltip title="Missed previous refill">
                <p class="text-muted mb-2.5 text-sm">
                  Answer <span class="text-default font-medium">Yes</span> if you filled up at some point and never
                  logged it, so there is a gap between your last entry and this one.
                </p>
                <p class="text-muted mb-2.5 text-sm">
                  Consumption is measured from one full tank to the next. With a fill-up missing in between, the fuel
                  used no longer matches the distance driven, so the figure would be wrong.
                </p>
                <ul class="text-muted list-disc space-y-1 ps-4 text-sm marker:text-dimmed">
                  <li>This fill-up gets no consumption figure.</li>
                  <li>Measuring starts over at your next full tank.</li>
                  <li>Refills before the gap keep their figures.</li>
                </ul>
                <p class="text-dimmed mt-2.5 text-xs">Amount, cost and odometer are saved either way.</p>
              </ResponsiveTooltip>
            </template>
            <PillTabs
              :items="[
                { label: 'Yes', value: true },
                { label: 'No', value: false },
              ]"
              v-model="formState.skippedRefill"
              aria-label="Missed previous refill"
              grow
            />
          </UFormField>
        </div>

        <UFormField name="fullRefill" label="Fill type">
          <PillTabs
            :items="[
              { label: 'Full', value: true },
              { label: 'Partial', value: false },
            ]"
            v-model="formState.fullRefill"
            aria-label="Fill type"
            grow
          />
        </UFormField>

        <!-- Cost breakdown -->
        <div class="">
          <div class="mb-1.5 flex items-center justify-between">
            <span class="text-muted text-xs font-medium mono-label text-2xs">Cost & Amount</span>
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
    </Transition>

    <template #footer>
      <div class="flex lg:ml-auto gap-2">
        <UButton type="button" size="lg" @click="goBack" label="Cancel" color="info" />
        <UButton
          type="button"
          color="primary"
          variant="solid"
          class="w-full justify-center"
          @click="formRef?.submit()"
          loadingAuto
          data-cy="submit-refill-btn"
          :label="editableRefill ? 'Update refill' : 'Create refill'"
        />
      </div>
    </template>
  </ResponsiveFormDialog>
  <RefillDeleteDialog
    v-if="editableRefill && !isNew"
    v-model:open="isDeleteModalOpen"
    :refill="editableRefill"
    @deleted="goBack"
  />
</template>
