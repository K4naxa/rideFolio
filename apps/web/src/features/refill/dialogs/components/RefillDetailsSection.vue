<script setup lang="ts">
import type { Refill } from "@repo/validation";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import RefillDetailsHero from "@/features/refill/dialogs/components/RefillDetailsHero.vue";

const props = defineProps<{
  refill: Refill;
  animateNumber?: boolean;
}>();
const { currencySymbol } = useUserPreferences();
</script>

<template>
  <div class="space-y-4">
    <!-- Hero: Consumption (when present) -->
    <RefillDetailsHero :refill="props.refill" :isLoading="false" />

    <!-- Stat list -->
    <ul>
      <AppDetailRow
        label="Volume"
        :value="`${props.refill.fuelVolume.value} ${props.refill.fuelVolume.unit}`"
      />

      <AppDetailRow label="Total Cost" v-if="props.refill.costTotal != null">
        {{ props.refill.costTotal.toFixed(2) }} {{ currencySymbol }}
        <span
          v-if="props.refill.pricePerUnit != null"
          class="text-muted-foreground ml-1.5 text-sm font-medium"
        >
          {{ props.refill.pricePerUnit.toFixed(3) }} {{ currencySymbol }}/{{
            props.refill.fuelVolume.unit
          }}
        </span>
      </AppDetailRow>

      <AppDetailRow
        label="Odometer"
        :value="`${props.refill.odometer.value?.toLocaleString()}${props.refill.odometer.unit}`"
      />
    </ul>

    <!-- Notes -->
    <section v-if="props.refill.notes" class="flex flex-col gap-2">
      <p class="text-muted-foreground text-sm font-medium">Notes</p>

      <span
        class="bg-elevated/75 text-foreground/85 rounded-md px-3 py-2.5 text-sm leading-relaxed whitespace-pre-line"
      >
        {{ props.refill.notes }}
      </span>
    </section>
  </div>
</template>
