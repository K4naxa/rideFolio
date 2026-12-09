<script setup lang="ts">
import { computed } from "vue";

import { useTimeline } from "@/lib/queries/timeline/timeline-query";
import { useVehicleLookup } from "@/lib/composables/useVehicleDisplay";
import TimelineEntryRow from "./TimelineEntryRow.vue";
import FetchError from "@/components/ui/FetchError.vue";
import { Spinner } from "@/components/ui/spinner";

/**
 * The latest few timeline entries, as a preview of the full Timeline page.
 *
 * Reads the same single `useTimeline` cache entry the Timeline page filters on
 * device, so opening the page after this costs no request. `vehicleId` narrows
 * it to one vehicle; without it this is the whole garage, and the rows name
 * their vehicle.
 */
const props = withDefaults(defineProps<{ vehicleId?: string | null; limit?: number; title?: string }>(), {
  limit: 5,
  title: "Recent activity",
});

const { data, isPending, isError, isFetching, refetch } = useTimeline();
const { getVehicleName } = useVehicleLookup();

const items = computed(() =>
  (data.value ?? [])
    .filter((item) => !props.vehicleId || item.vehicleId === props.vehicleId)
    // `filter` already returned a fresh array, so sorting in place is safe.
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, props.limit),
);
</script>

<template>
  <section class="flex flex-col gap-3">
    <AppSectionHeader :title="props.title" to="/timeline" />

    <AppCard class="overflow-hidden rounded-2xl p-0">
      <div v-if="isPending" class="grid min-h-40 place-items-center">
        <Spinner class="size-8 text-muted" />
      </div>
      <FetchError v-else-if="isError" title="Failed to load activity" :refetch :isFetching class="border-0" />
      <UEmpty
        v-else-if="items.length === 0"
        class="min-h-40"
        title="Nothing logged yet"
        description="Refills, services and finished to-dos show up here as you log them."
      />
      <!-- Preflight strips list-style, which makes Safari drop list semantics; the role restores them. -->
      <ul v-else role="list">
        <TimelineEntryRow
          v-for="item in items"
          :key="item.id"
          :item="item"
          :vehicle-name="props.vehicleId ? undefined : getVehicleName(item.vehicleId)"
        />
      </ul>
    </AppCard>
  </section>
</template>
