<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { useScrollShadow } from "@nuxt/ui/composables";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries.ts";
import { useNeedsAttention } from "../composables/useNeedsAttention.ts";
import NeedsAttentionRow from "./NeedsAttentionRow.vue";

const { attention, comingUp, isEmpty, isLoading, isError, isFetching, refetch } = useNeedsAttention();

// With a single vehicle every row would repeat the same name.
const { data: vehicles } = useVehicles();
const showVehicleName = computed(() => (vehicles.value?.length ?? 0) > 1);

const listEl = useTemplateRef("list");
const { style } = useScrollShadow(listEl);
</script>

<template>
  <section class="flex flex-col gap-3">
    <AppSectionHeader title="Needs attention" />

    <AppCard class="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden rounded-2xl p-2">
      <div v-if="isLoading" class="grid min-h-0 flex-1 place-items-center">
        <Spinner class="size-8 text-muted" />
      </div>
      <FetchError v-else-if="isError" class="min-h-0 flex-1" title="Failed to load to-dos" :refetch :isFetching />
      <UEmpty
        v-else-if="isEmpty"
        class="min-h-0 flex-1"
        title="All caught up"
        description="Nothing is due. To-dos with a date or odometer target will show up here."
      />

      <!--
        Desktop scrolls inside the row height the garage card sets; mobile is capped by
        DISPLAY_LIMITS instead, so it never overflows and the extra rows live behind "View all".
        Half-bleed scrollbar: see TodoPreviewSection.
      -->
      <div
        v-else
        ref="list"
        class="-mr-2 scrollbar-thin flex min-h-0 flex-1 flex-col gap-3 pr-2 lg:scrollbar-gutter-stable lg:overflow-y-auto"
        :style="style"
      >
        <ul v-if="attention.length">
          <NeedsAttentionRow v-for="item in attention" :key="item.id" :item :showVehicleName />
        </ul>

        <div v-if="comingUp.length" class="flex flex-col gap-1">
          <AppMonoLabel class="px-2">Coming up</AppMonoLabel>
          <ul>
            <NeedsAttentionRow v-for="item in comingUp" :key="item.id" :item :showVehicleName />
          </ul>
        </div>
      </div>
    </AppCard>
  </section>
</template>
