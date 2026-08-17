<script setup lang="ts">
import type { Refill } from "@repo/validation";
import { computed, onMounted, ref } from "vue";
import NumberFlow from "@number-flow/vue";

const props = defineProps<{
  refill?: Refill;
  isLoading: boolean;
  animateNumber?: boolean;
}>();

const consumptionValue = computed(() => props.refill?.consumption?.value ?? 0);
const hasConsumption = computed(
  () => !!props.refill?.consumption && !!props.refill.consumption.value,
);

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
  <AppCard v-if="!props.refill"> spinner </AppCard>

  <template v-else>
    <AppCard v-if="hasConsumption" class="success-hero consumption-bg">
      <span class="mono-label text-brand/80">Consumption</span>
      <div class="mt-1.5 flex items-baseline gap-1.5 leading-none">
        <span class="text-3xl font-semibold sm:text-4xl mono-data text-brand">
          <NumberFlow
            v-if="animateNumber"
            :value="displayValue"
            :animated="true"
            :suffix="props.refill.consumption.unit"
            class="number-flow-vue"
          >
          </NumberFlow>

          <template v-else>
            {{ props.refill.consumption.value }}
            <span class="text-muted text-xs font-semibold uppercase font-sans tracking-wide">
              {{ props.refill.consumption.unit }}
            </span>
          </template>
        </span>
      </div>
    </AppCard>

    <!--    Skipped Refill-->
    <AppCard
      v-else-if="props.refill.skippedRefill"
      class="success-hero border-warning/30 bg-warning/5 leading-tight"
    >
      <h3 class="text-warning">Previous refill was missed</h3>
      <span class="text-muted text-sm">
        Consumption resumes tracking after your next full refill.
      </span>
    </AppCard>

    <!--    Partial Fill-->
    <AppCard v-else-if="!props.refill.fullRefill" class="success-hero bg-elevated/60 leading-tight">
      <h3 class="text-base">Partial fill</h3>
      <span class="text-muted text-sm">
        Consumption is only calculated between full refills. Consumption cannot be calculated for
        this entry.
      </span>
    </AppCard>

    <!--    Other? = New baseline -->
    <AppCard v-else class="success-hero border-success/30 bg-success/5 leading-tight">
      <h3 class="text-success/80">Your new baseline</h3>
      <span class="text-muted text-sm">
        This is your new baseline. Your consumption figure lands here after your next full refill.
      </span>
    </AppCard>
  </template>
</template>

<style scoped>
@reference "../../../../assets/main.css";
.success-hero {
  @apply relative overflow-hidden rounded-lg border p-3;
}

.consumption-bg {
  background: linear-gradient(150deg, #25231f 0%, #1e1d1c 62%);
  border: 1px solid rgba(215, 209, 176, 0.2);
}
</style>

<style>
.number-flow-vue::part(suffix) {
  margin-left: 0.5em;
  font-size: var(--text-xs);
  color: var(--ui-text-muted);
}
</style>
