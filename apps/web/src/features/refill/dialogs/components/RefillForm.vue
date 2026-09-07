<script setup lang="ts">
import FormError from "@/components/forms/FormError.vue";
import AppDateTimeInput from "@/components/forms/AppDateTimeInput.vue";
import VehicleSelect from "@/components/vehicle-select/VehicleSelect.vue";
import {
  type RefillFormValues,
  refillSchema,
  type RefillOutput,
  type Refill,
} from "@repo/validation";
import { useRefillCostCalculations } from "@/features/refill/composables/useRefillCostCalculations.ts";
import {
  type RefillMode,
  useRefillPreferencesStore,
} from "@/features/refill/stores/refillPreferences.ts";
import { computed, reactive, ref, useTemplateRef, watch } from "vue";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle.ts";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import type { FormSubmitEvent } from "@nuxt/ui";
import { applyServerError } from "@/lib/api.ts";
import { useRefillCreate, useRefillEdit } from "@/features/refill/queries/refill-mutations.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import AppNumberInput from "@/components/forms/AppNumberInput.vue";
import ResponsiveTooltip from "@/components/ResponsiveTooltip.vue";
import { useEagerValidation } from "@/lib/composables/useEagerValidation";

const props = defineProps<{
  initialRefill?: Refill;
  mode: "create" | "edit";
  /** Preselects the vehicle on a create. Falls back to the vehicle in the route. */
  vehicleId?: string;
}>();

const emit = defineEmits<{
  (e: "success", data: Refill): void;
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
const buildInitialValues = (refill?: Refill): RefillFormValues => ({
  fullRefill: refill?.fullRefill ?? true,
  skippedRefill: refill?.skippedRefill ?? false,
  fuelAmount: refill?.fuelVolume?.value ?? undefined,
  pricePerUnit: refill?.pricePerUnit ?? undefined,
  costTotal: refill?.costTotal ?? undefined,
  notes: refill?.notes ?? undefined,
  date: refill?.date ? new Date(refill.date) : new Date(),
  vehicleId: refill?.vehicleId ?? props.vehicleId ?? currentVehicleId.value ?? "",
  odometer: refill?.odometer?.value ?? undefined,
});

const formEl = useTemplateRef("form");
const formState = reactive<RefillFormValues>(buildInitialValues(props.initialRefill));
const formError = ref<string | null>(null);

// RefillModal keys this component per refill, so a fresh mount is a fresh form.
const { validateOn, onValidationError } = useEagerValidation();

async function onSubmit(event: FormSubmitEvent<RefillOutput>) {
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
  if (props.initialRefill?.odometer?.value !== undefined)
    return String(props.initialRefill.odometer.value);
  // Return the last known refill odometer value
  return String(lastRefillOdometer.value ?? 0);
});
function switchInputMode(mode: RefillMode) {
  preferenceStore.setOdometerInputMode(mode);
  tripValue.value = undefined;
  formState.odometer = undefined;
}

// Hint rendered beside the odometer label. The two input modes need opposite
// halves of the same fact: typing a trip already states the distance, so the
// useful counterpart is the resulting reading; typing a reading hides the
// distance, so we spell out how far this refill sits from the last one. A
// period far off the usual makes a typo'd digit — or a genuinely long
// stretch — obvious before the entry is saved.
//
// Create mode only. `lastRefillValue` is the vehicle's *newest* refill, which
// while editing is often the entry being edited, so the delta would measure a
// refill against itself.
const odometerHint = computed<{ label: string; class: string } | undefined>(() => {
  if (props.mode === "edit") return undefined;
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
    class: delta > 0 ? "text-muted" : "text-error",
  };
});

// Derive odometer from trip value + the selected vehicle's last refill odometer.
// Re-runs whenever a trip changes, the vehicle changes (lastRefillOdometer updates),
// or the user switches to trip mode. Odometer-mode edits are left untouched.
watch(
  [tripValue, lastRefillOdometer, () => preferenceStore.odometerInputMode],
  ([trip, baseline, inputMode]) => {
    if (inputMode !== "trip") return;
    if (trip === undefined || isNaN(trip)) {
      formState.odometer = undefined;
      return;
    }
    formState.odometer = Number(baseline ?? 0) + Number(trip);
  },
);

defineExpose({
  submit: () => formEl.value?.submit(),
});
</script>

<template>
  <UForm
    ref="form"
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
        :disabled="mode === 'edit'"
        :value="formState.vehicleId"
        @valueChange="(value) => (formState.vehicleId = value)"
        placeholder="Select a vehicle"
      />
    </UFormField>

    <!-- Date & Odometer -->

    <div class="gaps-sm grid sm:grid-cols-2">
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

          <AppNumberInput
            v-else
            v-model="tripValue"
            placeholder="Trip value"
            class="flex-1"
            data-cy="trip-input"
          >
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
            <UButton
              color="neutral"
              variant="ghost"
              class="border bg-elevated"
              :icon="AppIcons.chevronDown"
              square
            />
          </UDropdownMenu>
        </UFieldGroup>
      </UFormField>
    </div>

    <!-- Fill Type -->
    <div class="gaps-md grid grid-cols-1 lg:grid-cols-2">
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

      <UFormField
        name="skippedRefill"
        label="Missed previous refill"
        :help="formState.skippedRefill ? 'No consumption figure for this fill-up' : ''"
        :ui="{
          labelWrapper: 'relative pe-6',
          hint: 'absolute inset-e-0 top-1/2 -translate-y-3/5 leading-none',
        }"
      >
        <template #hint>
          <ResponsiveTooltip title="Missed previous refill">
            <p class="text-muted mb-2.5 text-sm">
              Answer <span class="text-default font-medium">Yes</span> if you filled up at some
              point and never logged it, so there is a gap between your last entry and this one.
            </p>
            <p class="text-muted mb-2.5 text-sm">
              Consumption is measured from one full tank to the next. With a fill-up missing in
              between, the fuel used no longer matches the distance driven, so the figure would be
              wrong.
            </p>
            <ul class="text-muted list-disc space-y-1 ps-4 text-sm marker:text-dimmed">
              <li>This fill-up gets no consumption figure.</li>
              <li>Measuring starts over at your next full tank.</li>
              <li>Refills before the gap keep their figures.</li>
            </ul>
            <p class="text-dimmed mt-2.5 text-xs">
              Amount, cost and odometer are saved either way.
            </p>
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
</template>
