<script setup lang="ts">
import type { Measurement, Refill } from "@repo/validation";
import { computed } from "vue";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import RefillDetailsHero from "@/features/refill/dialogs/components/RefillDetailsHero.vue";

const props = defineProps<{
  refill: Refill;
  animateNumber?: boolean;
}>();
const { currencySymbol } = useUserPreferences();

// `Measurement.value` is nullable, so interpolating it straight into a template
// literal renders "null L" / "undefined km". Returning null instead lets
// AppDetailRow fall back to its own em dash.
function formatMeasurement(measurement: Measurement, grouped = false) {
  const { value, unit } = measurement;
  if (value == null) return null;
  return `${grouped ? value.toLocaleString() : value} ${unit}`;
}

const volume = computed(() => formatMeasurement(props.refill.fuelVolume));
// Grouped: odometers run into six figures, volumes never do.
const odometer = computed(() => formatMeasurement(props.refill.odometer, true));
</script>

<template>
  <div class="space-y-4">
    <!-- Hero: Consumption (when present) -->
    <RefillDetailsHero :refill="props.refill" :animate-number="props.animateNumber" />

    <!-- Stat list. A plain div, not a <ul> — AppDetailRow renders a <div>, and
         only <li> is valid as a list child. -->
    <div>
      <AppDetailRow label="Volume" :value="volume" />

      <AppDetailRow label="Total Cost" v-if="props.refill.costTotal != null">
        {{ props.refill.costTotal.toFixed(2) }} {{ currencySymbol }}
        <span
          v-if="props.refill.pricePerUnit != null"
          class="text-muted ml-1.5 text-sm font-medium"
        >
          {{ props.refill.pricePerUnit.toFixed(3) }} {{ currencySymbol }}/{{
            props.refill.fuelVolume.unit
          }}
        </span>
      </AppDetailRow>

      <AppDetailRow label="Odometer" :value="odometer" />

      <!-- Notes -->
      <AppDetailRow v-if="props.refill.notes" class="flex flex-col gap-2" label="Notes">
        <div class="w-full text-start text-sm whitespace-pre-line">
          {{ props.refill.notes }}
        </div>
      </AppDetailRow>
    </div>
  </div>
</template>
