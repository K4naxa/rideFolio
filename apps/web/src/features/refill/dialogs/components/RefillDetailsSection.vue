<script setup lang="ts">
import type { TRefillForClient } from "@repo/validation";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { computed, onMounted, ref } from "vue";
import NumberFlow from "@number-flow/vue";
import Icon from "@/components/icons/Icon.vue";

const props = defineProps<{
  refill: TRefillForClient;
  animateNumber?: boolean;
}>();
const { currencySymbol } = useUserPreferences();
const hasConsumption = computed(() => !!props.refill.consumption?.value);

const consumptionValue = computed(() => props.refill.consumption?.value ?? 0);

// NumberFlow only animates when its value changes, so on appearance we start
// from 0 and roll up to the real value once mounted (success modal only).
const displayValue = ref(props.animateNumber ? 0 : consumptionValue.value);
onMounted(() => {
  if (props.animateNumber) {
    requestAnimationFrame(() => {
      displayValue.value = consumptionValue.value;
    });
  }
});
</script>

<template>
  <div class="space-y-4">
    <!-- Hero: Consumption (when present) -->
    <div v-if="hasConsumption" class="success-hero consumption-bg">
      <span class="text-refill inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.08em] uppercase">
        <Icon name="droplets" class="size-3.5" />
        Average consumption
      </span>
      <div class="mt-1.5 flex items-baseline gap-1.5 leading-none tracking-tight text-white">
        <span class="text-3xl font-semibold tabular-nums sm:text-4xl">
          <NumberFlow
            v-if="props.animateNumber"
            :value="displayValue"
            :animated="true"
            :suffix="props.refill.consumption?.unit"
            class="number-flow-vue"
          />
          <template v-else>
            {{ props.refill.consumption?.value }}
            <span class="text-refill text-xs font-semibold tracking-[0.08em] uppercase">
              {{ props.refill.consumption?.unit }}
            </span>
          </template>
        </span>
      </div>
      <span aria-hidden="true" class="consumption-hue" />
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

.consumption-bg {
  background: hsl(191, 32%, 12%);
  border-color: hsl(191, 32%, 8%);
}

.consumption-hue {
  position: absolute;
  bottom: -46px;
  right: -26px;
  width: 140px;
  height: 140px;
  border-radius: 999px;
  background: oklch(0.6 0.13 200 / 0.25);
  filter: blur(32px);
  pointer-events: none;
}
</style>

<style>
.number-flow-vue::part(suffix) {
  margin-left: 0.5em;
  font-size: var(--text-sm) /* 0.875rem = 14px */;
  color: var(--color-refill);
}
</style>
