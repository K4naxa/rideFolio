<script setup lang="ts">
import type { Refill } from "@repo/validation";
import { computed } from "vue";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import RefillDetailsHero from "@/features/refill/dialogs/components/RefillDetailsHero.vue";
import { formatDate, formatTime } from "@/lib/utils/date";
import { formatMeasurement } from "@/lib/utils";

const props = defineProps<{
  refill: Refill;
  animateNumber?: boolean;
}>();
const { currencySymbol } = useUserPreferences();

// `Measurement.value` is nullable, so interpolating it straight into a template
// literal renders "null L" / "undefined km". Returning null instead lets
// AppDetailRow fall back to its own em dash.

const volume = computed(() => formatMeasurement(props.refill.fuelVolume));
// Grouped: odometers run into six figures, volumes never do.
const odometer = computed(() => formatMeasurement(props.refill.odometer, true));
</script>

<template>
  <div class="space-y-4">
    <RefillDetailsHero :refill="props.refill" :animate-number="props.animateNumber" />

    <div>
      <AppDetailRow label="Volume" mono :value="volume" :divider="false" />

      <AppDetailRow label="Total Cost" mono v-if="props.refill.costTotal != null">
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

      <AppDetailRow label="Odometer" mono :value="odometer" />
      <AppDetailRow label="Date" mono :value="formatDate(props.refill.date)" />
      <AppDetailRow label="Time" mono :value="formatTime(props.refill.date)" class="border-b" />

      <!-- Notes -->
      <AppDetailRow
        v-if="props.refill.notes"
        class="border-t-0 flex flex-col gap-2 mt-4"
        label="Notes"
      >
        <div class="w-full text-start text-sm whitespace-pre-line">
          {{ props.refill.notes }}
        </div>
      </AppDetailRow>
    </div>
  </div>
</template>
