<script setup lang="ts">
import { computed, ref } from "vue";
import { TZDate } from "@date-fns/tz";
import { startOfMonth, subMonths } from "date-fns";

import RunningCostsCard from "./RunningCostsCard.vue";
import ConsumptionCard from "./ConsumptionCard.vue";

type Range = 6 | 12 | "all";

const range = ref<Range>(12);

const rangeOptions = [
  { label: "6M", value: 6 },
  { label: "12M", value: 12 },
  { label: "All", value: "all" },
];

// Month boundaries are cut in the viewer's zone (ADR 0001), and both cards cut
// on the same ones so a month on the left is the same month on the right.
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

/** First instant of the window, or null for "All" — each card then starts at its own first record. */
const from = computed(() =>
  range.value === "all"
    ? null
    : new Date(startOfMonth(subMonths(new TZDate(new Date(), tz), range.value - 1)).getTime()),
);

const rangeLabel = computed(() => (range.value === "all" ? "All" : `${range.value} M`));
</script>

<template>
  <section class="flex flex-col gap-2">
    <header class="flex shrink-0 items-center gap-2">
      <h3>Costs & consumption</h3>
      <div class="ml-auto flex items-center gap-2">
        <UTabs v-model="range" variant="link" color="primary" size="xs" :content="false" :items="rangeOptions" />
      </div>
    </header>
    <div class="grid gap-4 lg:grid-cols-2">
      <RunningCostsCard :from="from" :tz="tz" :range-label="rangeLabel" />
      <ConsumptionCard :from="from" :tz="tz" :range-label="rangeLabel" />
    </div>
  </section>
</template>
