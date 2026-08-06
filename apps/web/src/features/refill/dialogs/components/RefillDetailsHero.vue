<script setup lang="ts">
import type { Refill } from "@repo/validation";
import { computed, onMounted, ref } from "vue";
import NumberFlow from "@number-flow/vue";

const props = defineProps<{
  refill: Refill | undefined;
  isLoading: boolean;
  animateNumber?: boolean;
}>();

const consumptionValue = computed(() => props.refill?.consumption?.value ?? 0);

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
  <AppCard v-if="!props.refill"></AppCard>

  <template v-else>
    <AppCard v-if="props.refill.consumption" class="success-hero consumption-bg">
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
  font-size: var(--text-xs);
  color: var(--ui-text-muted);
}
</style>
