<script setup lang="ts">
import type { Refill } from "@repo/validation";
import { computed, onMounted, ref } from "vue";
import NumberFlow from "@number-flow/vue";

const props = withDefaults(
  defineProps<{
    refill?: Refill;
    isLoading?: boolean;
    animateNumber?: boolean;
  }>(),
  { isLoading: false },
);

// Flattened out of `refill.consumption` on purpose: a `hasConsumption` computed
// does not narrow `props.refill.consumption` for the template, so reading
// `.value`/`.unit` off it there is a null error every time.
const consumptionValue = computed(() => props.refill?.consumption?.value ?? 0);
const consumptionUnit = computed(() => props.refill?.consumption?.unit ?? "");
const hasConsumption = computed(() => !!props.refill?.consumption?.value);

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
  <AppCard
    v-if="props.isLoading || !props.refill"
    padding="sm"
    class="success-hero flex justify-center"
  >
    <AppSpinner size="md" label="Loading consumption" />
  </AppCard>

  <template v-else>
    <AppCard v-if="hasConsumption" padding="sm" class="success-hero consumption-bg">
      <span class="mono-label text-brand/80">Consumption</span>
      <div class="mt-1.5 flex items-baseline gap-1.5 leading-none">
        <span class="text-3xl font-semibold sm:text-4xl mono-data text-brand">
          <NumberFlow
            v-if="animateNumber"
            :value="displayValue"
            :animated="true"
            :suffix="consumptionUnit"
            class="number-flow-vue"
          >
          </NumberFlow>

          <template v-else>
            {{ consumptionValue }}
            <span class="text-muted text-xs font-semibold uppercase font-sans tracking-wide">
              {{ consumptionUnit }}
            </span>
          </template>
        </span>
      </div>
    </AppCard>

    <!--    Skipped Refill-->
    <AppCard
      v-else-if="props.refill.skippedRefill"
      padding="sm"
      class="success-hero border-warning/30 bg-warning/5 leading-tight"
    >
      <h3 class="text-warning">Previous refill was missed</h3>
      <span class="text-muted text-sm">
        Consumption resumes tracking after your next full refill.
      </span>
    </AppCard>

    <!--    Partial Fill-->
    <AppCard
      v-else-if="!props.refill.fullRefill"
      padding="sm"
      class="success-hero bg-elevated/60 leading-tight"
    >
      <h3 class="text-base">Partial fill</h3>
      <span class="text-muted text-sm">
        Consumption is only calculated between full refills. Consumption cannot be calculated for
        this entry.
      </span>
    </AppCard>

    <!--    Other? = New baseline -->
    <AppCard v-else padding="sm" class="success-hero border-success/30 bg-success/5 leading-tight">
      <h3 class="text-success/80">Your new baseline</h3>
      <span class="text-muted text-sm">
        This is your new baseline. Your consumption figure lands here after your next full refill.
      </span>
    </AppCard>
  </template>
</template>

<style scoped>
@reference "../../../../assets/main.css";
/* Radius, border and padding come from AppCard (`padding="sm"` is the same
   12px). Re-declaring `p-3` here only won on scoped-selector specificity over
   AppCard's `p-5`, which is not a contract worth leaning on. */
.success-hero {
  @apply relative overflow-hidden;
}

/* Derived from the primary + elevated tokens rather than literal hexes: the
   hardcoded #25231f/#1e1d1c pair was a dark-mode gradient that turned the card
   near-black in light mode, dropping `text-brand` (#6E6535) well below AA. */
.consumption-bg {
  background: linear-gradient(
    150deg,
    color-mix(in srgb, var(--ui-primary) 6%, var(--ui-bg-elevated)) 0%,
    var(--ui-bg-elevated) 62%
  );
  border: 1px solid color-mix(in srgb, var(--ui-primary) 20%, transparent);
}
</style>

<style>
.number-flow-vue::part(suffix) {
  margin-left: 0.5em;
  font-size: var(--text-xs);
  color: var(--ui-text-muted);
}
</style>
