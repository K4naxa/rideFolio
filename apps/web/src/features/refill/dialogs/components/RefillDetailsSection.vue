<script setup lang="ts">
import type { TRefillForClient } from "@repo/validation";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { computed } from "vue";
import Icon from "@/components/icons/Icon.vue";

const props = defineProps<{
  refill: TRefillForClient;
}>();
const { currencySymbol } = useCurrentUser();
const hasConsumption = computed(() => !!props.refill.consumption?.value);
</script>

<template>
  <div class="space-y-4">
    <!-- Hero: Consumption (when present) -->
    <div v-if="hasConsumption" class="success-hero border-refill/30 bg-refill/5">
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

    <!--    Missed Refill-->
    <div v-else-if="props.refill.skippedRefill" class="success-hero border-warning/30 bg-warning/5 leading-tight">
      <h3 class="text-warning">Previous refill was missed</h3>
      <span class="text-muted text-sm"> Consumption resumes tracking after your next full refill. </span>
    </div>

    <!--    Partial Fill-->
    <div v-else-if="!props.refill.fullRefill" class="success-hero bg-elevated/60 leading-tight">
      <h3 class="text-base">Partial fill</h3>
      <span class="text-muted text-sm">
        Consumption is only calculated between full refills. Consumption cannot be calculated for this entry.
      </span>
    </div>

    <!--    Other? = New baseline -->
    <div v-else class="success-hero border-success/30 bg-success/5 leading-tight">
      <h3 class="text-success/80">Your new baseline</h3>
      <span class="text-muted text-sm">
        This is your new baseline. Your consumption figure lands here after your next full refill.
      </span>
    </div>

    <!-- Stat list -->
    <dl class="rise rise-2 divide-border divide-y">
      <div class="flex items-center justify-between py-3">
        <dt class="text-muted-foreground text-sm font-medium">Volume</dt>
        <dd class="text-foreground text-base font-bold tracking-tight tabular-nums">
          {{ props.refill.fuelVolume.value }} {{ props.refill.fuelVolume.unit }}
        </dd>
      </div>

      <div v-if="props.refill.costTotal != null" class="flex items-center justify-between py-3">
        <dt class="text-muted-foreground text-sm font-medium">Total cost</dt>
        <dd class="text-foreground text-base font-bold tracking-tight tabular-nums">
          {{ props.refill.costTotal.toFixed(2) }} {{ currencySymbol }}
          <span v-if="props.refill.pricePerUnit != null" class="text-muted-foreground ml-1.5 text-sm font-medium">
            {{ props.refill.pricePerUnit.toFixed(3) }} {{ currencySymbol }}/{{ props.refill.fuelVolume.unit }}
          </span>
        </dd>
      </div>

      <div class="flex items-center justify-between py-3">
        <dt class="text-muted-foreground text-sm font-medium">Odometer</dt>
        <dd class="text-foreground text-base font-bold tracking-tight tabular-nums">
          {{ props.refill.odometer.value?.toLocaleString() ?? "N/A" }} {{ props.refill.odometer.unit }}
        </dd>
      </div>
    </dl>

    <!-- Notes -->
    <section v-if="props.refill.notes" class="flex flex-col gap-2">
      <p class="text-muted-foreground text-sm font-medium">Notes</p>

      <span
        class="bg-elevated/75 text-foreground/85 rounded-md px-3 py-2.5 text-sm leading-relaxed whitespace-pre-line"
      >
        {{ props.refill.notes }}
      </span>
    </section>

    <!-- Creator -->
    <div v-if="refill.creator" class="text-muted-foreground inline-flex items-center gap-2 text-sm">
      <span class="bg-muted text-muted-foreground inline-flex size-5 items-center justify-center rounded-full">
        <Icon name="user" size="sm" class="size-3" />
      </span>
      <span>
        Logged by <strong class="text-foreground/80 font-medium">{{ refill.creator.name }}</strong></span
      >
    </div>
    <!--    -->
  </div>
</template>

<style scoped>
@reference "../../../../assets/main.css";
.success-hero {
  @apply relative overflow-hidden rounded-lg border p-3;
}
</style>
