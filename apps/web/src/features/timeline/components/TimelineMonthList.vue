<script setup lang="ts">
import type { TimelineItem } from "@repo/validation";
import { computed, useId } from "vue";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { groupByMonth, money } from "../lib/timelineEntry.ts";
import TimelineEntryRow from "./TimelineEntryRow.vue";

/**
 * The Timeline page's list: one inset card per month, the month's spend in its
 * header. History is read month by month, so the grouping answers "what did
 * September cost?" before a row is read — and gives mobile the month that a
 * bare "31" never said.
 *
 * Each month header pins under the page's filter bar (`--filter-bar-h`, set by
 * TimelineView). Where scroll-state queries exist it gains a hairline once it
 * is actually stuck; elsewhere it still pins, on the same opaque background, so
 * nothing depends on the enhancement.
 */
const props = defineProps<{
  items: TimelineItem[];
  vehicleNameFor?: (item: TimelineItem) => string | undefined;
}>();

const { currencySymbol } = useUserPreferences();
const months = computed(() => groupByMonth(props.items));
const id = useId();
</script>

<template>
  <div class="timeline-months flex flex-col gap-6">
    <section v-for="month in months" :key="month.key" :aria-labelledby="`${id}-${month.key}`" class="flex flex-col">
      <div
        class="timeline-month-sticky sticky top-[calc(var(--sticky-top)+var(--filter-bar-h,0px))] z-10 -mx-4 sm:-mx-6 lg:mx-0"
      >
        <header
          class="timeline-month-bar flex items-baseline justify-between gap-3 surface-1 px-4 pt-2 pb-2.5 sm:px-6 lg:px-1"
        >
          <h2 :id="`${id}-${month.key}`" class="text-base font-semibold text-highlighted">{{ month.label }}</h2>
          <p class="text-sm text-muted">
            {{ month.items.length }} {{ month.items.length === 1 ? "entry" : "entries"
            }}<template v-if="month.total > 0"
              >, <span class="text-highlighted tabular-nums">{{ money(month.total, currencySymbol) }}</span></template
            >
          </p>
        </header>
      </div>

      <!-- Preflight strips list-style, which makes Safari drop list semantics; the role restores them. -->
      <ul role="list" class="overflow-clip rounded-xl border border-default surface-2">
        <TimelineEntryRow
          v-for="item in month.items"
          :key="item.id"
          :item="item"
          :vehicle-name="vehicleNameFor?.(item)"
        />
      </ul>
    </section>
  </div>
</template>

<style scoped>
/* The stuck-state hairline. Progressive enhancement: the query is ignored where
   scroll-state containers aren't supported, and the header already reads on its
   opaque background without it. Only box-shadow changes, so no layout shift and
   no scroll-anchoring oscillation. */
.timeline-month-sticky {
  container-type: scroll-state;
  container-name: timeline-month;
}

.timeline-month-bar {
  transition: box-shadow 150ms ease-out;
}

@container timeline-month scroll-state(stuck: top) {
  .timeline-month-bar {
    box-shadow: 0 1px 0 var(--ui-border);
  }
}
</style>

<style>
/* Focus Not Obscured: keyboard focus scrolls rows into view below both sticky
   layers (filter bar + month header), not under them. Unscoped because the
   scroller is an ancestor — the document below lg, AuthLayout's <main> from lg —
   and only one of the two scrolls at a time, so setting both is harmless.
   --filter-bar-h is measured by TimelineView; 2.75rem is the month header. */
:root:has(.timeline-months),
main:has(.timeline-months) {
  scroll-padding-top: calc(var(--sticky-top) + var(--filter-bar-h, 0px) + 2.75rem);
}
</style>
