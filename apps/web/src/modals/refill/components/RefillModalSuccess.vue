<script setup lang="ts">
import type { TRefillForClient } from "@repo/validation";
import Icon from "@/components/icons/Icon.vue";
import { computed } from "vue";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";

const props = defineProps<{
  isEditing: boolean;
  refill: TRefillForClient;
}>();

const { currencySymbol } = useCurrentUser();

const hasConsumption = computed(() => !!props.refill.consumption?.value);

const consumptionContextMessage = computed(() => {
  if (!props.refill) return "";
  if (props.refill.skippedRefill)
    return "Marked as missed previous refill — consumption resumes after your next full fill.";
  if (!props.refill.fullRefill) return "Partial fill recorded. Consumption is calculated only between full refills.";
  return "First full refill on record — consumption will start tracking from your next full fill.";
});
</script>

<template>
  <section class="refill-success gaps-md flex flex-col" data-cy="refill-success-view">
    <!-- Confirmation marker -->
    <div class="refill-success__row flex items-center gap-2.5">
      <span
        class="bg-refill/10 text-refill ring-refill/12 inline-flex size-7 items-center justify-center rounded-full ring-1"
      >
        <Icon name="check" class="size-4" />
      </span>
      <span class="text-toned text-sm font-medium tracking-tight">
        {{ isEditing ? "Updated" : "Logged" }} successfully</span
      >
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
          {{ props.refill.consumption?.value }}
        </span>
        <span class="text-refill/70 text-sm font-medium">{{ props.refill.consumption?.unit }}</span>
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
          {{ props.refill.fuelVolume.value }}
          <span class="text-muted-foreground text-xs font-medium">{{ props.refill.fuelVolume.unit }}</span>
        </span>
      </div>
      <div v-if="props.refill.costTotal != null" class="border-border flex flex-col gap-1 pl-4">
        <span class="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">Total cost</span>
        <span class="text-foreground text-lg leading-none font-semibold tracking-tight">
          {{ props.refill.costTotal.toFixed(2) }} {{ currencySymbol }}
        </span>
      </div>
      <div v-else class="border-border flex flex-col gap-1 pl-4">
        <span class="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">Odometer</span>
        <span
          class="text-foreground inline-flex items-baseline gap-1.5 text-lg leading-none font-medium tracking-tight"
        >
          {{ props.refill.odometer.value?.toLocaleString() ?? "N/A" }}
          <span class="text-muted-foreground text-xs font-medium">{{ props.refill.odometer.unit }}</span>
        </span>
      </div>
    </div>

    <!-- Secondary tiles -->
    <div v-if="props.refill.costTotal != null" class="refill-success__row flex flex-wrap gap-2">
      <div class="border-border flex min-w-fit flex-1 shrink-0 flex-col gap-1 rounded-md border px-3 py-2.5">
        <span
          class="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-medium tracking-wide uppercase"
        >
          <Icon name="odoDistance" class="size-3.5" />
          Odometer
        </span>
        <span class="text-foreground inline-flex items-baseline gap-1 text-sm font-semibold tracking-tight">
          {{ props.refill.odometer.value?.toLocaleString() ?? "N/A" }}
          <span class="text-muted-foreground text-xs font-medium">{{ props.refill.odometer.unit }}</span>
        </span>
      </div>
      <div
        v-if="props.refill.pricePerUnit != null"
        class="border-border flex min-w-fit flex-1 shrink-0 flex-col gap-1 rounded-md border px-3 py-2.5"
      >
        <span
          class="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-medium tracking-wide uppercase"
        >
          <Icon name="billing" class="size-3.5" />
          Unit price
        </span>
        <span class="text-foreground inline-flex items-baseline gap-1 text-sm font-semibold tracking-tight">
          {{ props.refill.pricePerUnit.toFixed(3) }} {{ currencySymbol }}
          <span class="text-muted-foreground text-xs font-medium">/ {{ props.refill.fuelVolume.unit }}</span>
        </span>
      </div>
    </div>
  </section>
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
