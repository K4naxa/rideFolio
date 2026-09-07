<script setup lang="ts">
import type { Refill } from "@repo/validation";
import { computed, onMounted, ref } from "vue";
import NumberFlow from "@number-flow/vue";
import ConsumptionRangeStrip from "@/features/refill/components/ConsumptionRangeStrip.vue";
import ConsumptionRangeStripPlaceholder from "@/features/refill/components/ConsumptionRangeStripPlaceholder.vue";
import { useConsumptionStrip } from "@/features/refill/composables/useConsumptionStrip";
import { formatStripValue } from "@/features/refill/lib/consumption-stats";
import { AppIcons } from "@/assets/AppIcons.ts";
import { formatNumber } from "@/lib/utils.ts";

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

// `status` drives the placeholder: the card reserves half its width for the
// strip, so an absent model has to be explained rather than left as a gap.
const {
  model: strip,
  placeholderStatus,
  sampleCount,
  refillsNeeded,
} = useConsumptionStrip(
  () => props.refill?.vehicleId,
  () => props.refill?.consumption?.value,
);

// The figures the strip no longer prints. They live in the info popover instead,
// so the card carries one number and a picture rather than a small table.
const withUnit = (text: string) =>
  consumptionUnit.value ? `${text} ${consumptionUnit.value}` : text;

const rangeLabel = computed(() =>
  strip.value
    ? withUnit(
        `${formatStripValue(strip.value, strip.value.band.from)}–${formatStripValue(strip.value, strip.value.band.to)}`,
      )
    : null,
);
const medianLabel = computed(() =>
  strip.value ? withUnit(formatStripValue(strip.value, strip.value.median.value)) : null,
);
const currentLabel = computed(() =>
  strip.value ? withUnit(formatStripValue(strip.value, strip.value.current.value)) : null,
);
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
      <div class="flex items-center justify-between gap-3">
        <span class="mono-label text-primary/80">Consumption</span>

        <!-- Only once the band is real: naming a sample the strip is not
             drawing yet would read as a claim about it. -->
        <div v-if="strip" class="flex items-center gap-1.5">
          <span class="mono-label">Against {{ sampleCount }} refills</span>
          <ResponsiveTooltip title="How this compares" nested>
            <template #trigger>
              <UButton
                variant="ghost"
                color="neutral"
                size="xs"
                square
                :icon="AppIcons.help"
                aria-label="Explain the consumption range"
                class="-my-1 [&_svg]:size-3.5"
              />
            </template>

            <p class="text-muted mb-3 text-sm">
              Half of this vehicle's refills land inside the typical range. The median is the
              midpoint of them all. Unusually high or low entries are left out.
            </p>

            <AppDetailRow label="Typical" :value="rangeLabel" :divider="false" mono />
            <AppDetailRow label="Median" :value="medianLabel" mono />
            <AppDetailRow label="This refill" :value="currentLabel" mono />
            <AppDetailRow label="Refills" :value="sampleCount" mono />
          </ResponsiveTooltip>
        </div>
      </div>

      <!-- Stacked below lg, side by side above it.
           Narrow screens cannot carry both: the number and the strip share
           ~356px on a phone, which leaves the strip ~210px — barely wider than
           the legend's own intrinsic width, so the legend wrapped and the track
           was too short to separate the band edges from the marker. Stacking
           gives the strip the full card width (and with it, room for the dot
           cloud) at the cost of one row, in a drawer that already scrolls.
           The number keeps its size either way: on its own row it has nothing
           to compete with, so it was never the thing that had to give. -->
      <div class="mt-1.5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
        <span
          class="text-3xl font-semibold sm:text-4xl mono-data text-primary leading-none shrink-0"
        >
          <NumberFlow
            v-if="animateNumber"
            :value="displayValue"
            :animated="true"
            :suffix="consumptionUnit"
            class="number-flow-vue"
          >
          </NumberFlow>

          <template v-else>
            <!-- No whitespace between these: Vue condenses the newline into a
                 literal space, and at this font size that gap is far too wide.
                 The unit's own margin sets the spacing instead. -->
            {{ formatNumber(consumptionValue)
            }}<span
              class="text-muted ml-1.5 text-xs font-semibold uppercase font-sans tracking-wide"
              >{{ consumptionUnit }}</span
            >
          </template>
        </span>

        <!-- `lg:flex-1`, not `flex-1`: in the stacked column that would grow the
             strip's *height*. Stretched to full width by the column's default
             cross-axis alignment instead. -->
        <ConsumptionRangeStrip
          v-if="strip"
          :model="strip"
          :unit="consumptionUnit"
          :animate="props.animateNumber"
          class="lg:shrink-0 lg:flex-1"
        />
        <ConsumptionRangeStripPlaceholder
          v-else-if="placeholderStatus"
          :status="placeholderStatus"
          :refills-needed="refillsNeeded"
          class="lg:shrink-0 lg:flex-1"
        />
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
   near-black in light mode, dropping `text-primary` (#6E6535) well below AA. */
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
