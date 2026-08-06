<script setup lang="ts">
import type { TimelineItem } from "@repo/validation";

import { computed } from "vue";
import { formatDate, formatDateMonth, formatDay } from "@/lib/utils/date.ts";
import { formatDateTime } from "@/lib/utils/date.ts";

import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { useModalStore } from "@/stores/modal.ts";

/**
 * One entry in the timeline ledger.
 *
 * The design gives every event type the same skeleton — date, type tag,
 * headline, mono metadata, then two right-aligned numeric columns — so a
 * hundred rows stay scannable. Only what fills those slots is per-type, which
 * is what `entry` below resolves.
 */
const props = defineProps<{
  item: TimelineItem;
  /** Resolved by the list — a row must not run a lookup composable per item. */
  vehicleName?: string;
}>();

const { currencySymbol } = useUserPreferences();
const modalStore = useModalStore();

const date = computed(() => new Date(props.item.timestamp));

// `dateStyle: undefined` overrides formatDate's "medium" default — Intl throws
// when dateStyle is combined with individual components.
const time = computed(() =>
  formatDate(date.value, { dateStyle: undefined, hour: "2-digit", minute: "2-digit" }),
);

function money(value: number | null | undefined) {
  return value == null ? null : `${value.toFixed(2)} ${currencySymbol.value}`;
}

function distance(measure: { value: number | null; unit: string } | null | undefined) {
  if (!measure?.value) return null;
  return `${measure.value.toLocaleString()} ${measure.unit}`;
}

type Entry = {
  tag: string;
  /** Solid tag for refills — the highest-volume type — outlined for the rest. */
  accent: boolean;
  headline: string;
  /** Mono metadata, joined with the design's middot separator. */
  meta: string[];
  /** First numeric column: the type's characteristic measure. */
  metric: string | null;
  /** Second numeric column, always money. */
  cost: string | null;
  /** Completed work reads as history, not as an active record. */
  done: boolean;
};

const entry = computed<Entry>(() => {
  const item = props.item;

  switch (item.type) {
    case "refill": {
      const { fuelVolume, odometer, consumption, fullRefill, skippedRefill, costTotal } = item.data;
      return {
        tag: "Refill",
        accent: true,
        headline: `${fuelVolume.value} ${fuelVolume.unit}`,
        meta: [
          distance(odometer),
          fullRefill ? "Full tank" : "Partial fill",
          skippedRefill ? "Missed prior" : null,
        ].filter((part): part is string => part != null),
        metric:
          consumption?.value != null ? `${consumption.value.toFixed(1)} ${consumption.unit}` : null,
        cost: money(costTotal),
        done: false,
      };
    }

    case "maintenance": {
      const { title, odometerData, serviceProvider, parts, costTotal } = item.data;
      return {
        tag: "Service",
        accent: false,
        headline: title,
        meta: [
          distance(odometerData),
          serviceProvider,
          parts.length ? `${parts.length} ${parts.length === 1 ? "part" : "parts"}` : null,
        ].filter((part): part is string => part != null),
        metric: null,
        cost: money(costTotal),
        done: false,
      };
    }

    case "todo": {
      const { title, completedData } = item.data;
      return {
        tag: "Todo",
        accent: false,
        headline: title,
        meta: completedData?.date
          ? [`Done ${formatDate(completedData.date, { dateStyle: "medium" })}`]
          : [],
        metric: "Done",
        cost: null,
        done: true,
      };
    }
  }
});

function openDetails() {
  switch (props.item.type) {
    case "refill":
      modalStore.onOpen("refillDetails", props.item.data.id);
      break;
    case "maintenance":
      modalStore.onOpen("maintenanceDetails", props.item.data.id);
      break;
    case "todo":
      modalStore.onOpen("todoDetails", props.item.data.id);
      break;
  }
}

/** Screen readers get the full sentence the visual columns spell out. */
const label = computed(() =>
  [entry.value.tag, entry.value.headline, props.vehicleName, formatDateTime(date.value)]
    .filter(Boolean)
    .join(", "),
);
</script>

<template>
  <li class="row-divider-inset">
    <button
      type="button"
      :aria-label="label"
      class="hover:bg-muted focus-visible:ring-primary flex w-full cursor-pointer gap-3 rounded px-2 py-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset sm:items-center sm:gap-4"
      @click="openDetails"
    >
      <!-- ── Date ─────────────────────────────────────────────────── -->
      <div class="flex w-9 shrink-0 flex-col gap-1.5 pt-px sm:w-18">
        <span class="mono-data text-sm leading-none">
          <span class="hidden lg:block">{{ formatDateMonth(item.timestamp) }} </span>
          <span class="lg:hidden">{{ formatDay(item.timestamp) }}</span>
        </span>
        <span class="mono-label">{{ time }}</span>
      </div>

      <!-- Own column on desktop; rides above the headline on mobile. -->
      <UBadge
        :color="entry.accent ? 'primary' : 'neutral'"
        :variant="entry.accent ? 'solid' : 'outline'"
        :label="entry.tag"
        class="hidden w-24 shrink-0 justify-center sm:flex uppercase font-medium"
      />

      <!-- ── Content ──────────────────────────────────────────────── -->
      <div class="flex min-w-0 flex-1 flex-col gap-1.5">
        <div class="flex items-center gap-2 sm:hidden">
          <UBadge
            :color="entry.accent ? 'primary' : 'neutral'"
            :variant="entry.accent ? 'solid' : 'outline'"
            :label="entry.tag"
          />
          <span v-if="vehicleName" class="mono-label truncate">{{ vehicleName }}</span>
        </div>

        <span
          class="wrap-break-word text-sm leading-snug font-medium"
          :class="entry.done ? 'text-muted line-through' : 'text-highlighted'"
        >
          {{ entry.headline }}
        </span>

        <span class="mono-label flex flex-wrap items-center gap-x-2 gap-y-1">
          <span v-if="vehicleName" class="hidden sm:inline">{{ vehicleName }}</span>
          <template v-for="(part, i) in entry.meta" :key="part">
            <span v-if="i > 0 || vehicleName" class="hidden sm:inline" aria-hidden="true">·</span>
            <span>{{ part }}</span>
          </template>
        </span>

        <!-- The numeric columns have nowhere to sit on a phone, so they fold
             in under the headline rather than being dropped. -->
        <div v-if="entry.metric || entry.cost" class="flex items-center gap-3 sm:hidden">
          <span v-if="entry.metric" class="mono-data text-brand text-xs">{{ entry.metric }}</span>
          <span v-if="entry.cost" class="mono-data text-xs">{{ entry.cost }}</span>
        </div>
      </div>

      <!-- ── Numeric columns ──────────────────────────────────────── -->
      <span class="mono-data text-brand hidden w-24 shrink-0 text-right text-[13px] sm:block">
        <template v-if="entry.metric">{{ entry.metric }}</template>
        <span v-else class="text-dimmed" aria-hidden="true">—</span>
      </span>
      <span class="mono-data hidden w-20 shrink-0 text-right text-[13px] sm:block">
        <template v-if="entry.cost">{{ entry.cost }}</template>
        <span v-else class="text-dimmed" aria-hidden="true">—</span>
      </span>
    </button>
  </li>
</template>
