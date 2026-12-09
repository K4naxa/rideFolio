<script setup lang="ts">
import type { TimelineItem } from "@repo/validation";
import { computed, useId } from "vue";
import { formatDateMonth } from "@/lib/utils/date.ts";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { useModalStore } from "@/stores/modal.ts";
import { describeTimelineItem } from "../lib/timelineEntry.ts";
import TimelineDetails from "./TimelineDetails.vue";

/**
 * One timeline entry: activity tile, headline, icon-led details, and the
 * numbers on the trailing edge.
 *
 * The grid is the column contract. On a phone it is tile | text | amount, with
 * consumption folded into the details line; from lg it gains a fixed
 * consumption track, and the fixed tracks are what keep the numbers aligned
 * across separate month cards.
 *
 * The button is named by its visible headline (prefixed with the type for
 * screen readers) and described by the rest, rather than an aria-label that
 * would drift from what is painted.
 */
const props = defineProps<{
  item: TimelineItem;
  /** Resolved by the list — a row must not run a lookup composable per item. */
  vehicleName?: string;
}>();

const { currencySymbol } = useUserPreferences();
const modalStore = useModalStore();

const view = computed(() => describeTimelineItem(props.item, currencySymbol.value));

const id = useId();
const ids = { name: `${id}-name`, details: `${id}-details`, metric: `${id}-metric`, amount: `${id}-amount` };

function openDetails() {
  const { type, id: itemId } = props.item;
  if (type === "refill") modalStore.onOpen("refillDetails", itemId);
  else if (type === "serviceRecord") modalStore.onOpen("serviceDetails", itemId);
  else modalStore.onOpen("todoDetails", itemId);
}
</script>

<template>
  <li class="row-divider-inset">
    <button
      type="button"
      :aria-labelledby="ids.name"
      :aria-describedby="[ids.details, view.metric && ids.metric, ids.amount].filter(Boolean).join(' ')"
      class="grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset active:bg-elevated lg:grid-cols-[auto_minmax(0,1fr)_7rem_6rem] lg:gap-4"
      @click="openDetails"
    >
      <LogTypeIcon :type="view.iconType" :icon="view.icon" size="lg" class="rounded-xl p-2.5" />

      <span class="flex min-w-0 flex-col gap-1">
        <span :id="ids.name" class="truncate font-medium text-highlighted">
          <span class="sr-only">{{ view.typeLabel }}: </span>{{ view.title }}
        </span>
        <TimelineDetails
          :id="ids.details"
          :details="view.details"
          :vehicle-name="vehicleName"
          :metric="view.metric"
          metric-class="lg:hidden"
        />
      </span>

      <!-- Consumption is painted twice (in the details line on a phone, its own
           column from lg), so both copies are hidden from assistive tech and this
           one absolutely-positioned node describes it, at every width. -->
      <span v-if="view.metric" :id="ids.metric" class="sr-only">Consumption {{ view.metric }}</span>
      <span aria-hidden="true" class="hidden text-right text-sm text-primary tabular-nums lg:block">
        {{ view.metric }}
      </span>

      <span :id="ids.amount" class="flex flex-col items-end gap-1">
        <span v-if="view.cost" class="mono-data text-sm"><span class="sr-only">Cost </span>{{ view.cost }}</span>
        <time :datetime="new Date(item.timestamp).toISOString()" class="text-xs text-dimmed tabular-nums">
          {{ formatDateMonth(item.timestamp) }}
        </time>
      </span>
    </button>
  </li>
</template>
