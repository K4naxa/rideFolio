<script setup lang="ts">
import NotesList from "@/components/notes/NotesList.vue";
import { useNotes } from "@/lib/queries/notes/note-queries.ts";
import { useRouter } from "vue-router";
import { computed, ref } from "vue";

import AppPageHeader from "@/components/app/AppPageHeader.vue";
import AppToolbar from "@/components/app/toolbar/AppToolbar.vue";
import AppToolbarFilter from "@/components/app/toolbar/AppToolbarFilter.vue";
import AppFilterChip from "@/components/app/toolbar/AppFilterChip.vue";
import AppFilterChipRow from "@/components/app/toolbar/AppFilterChipRow.vue";
import VehicleFilterList from "@/components/vehicles/VehicleFilterList.vue";
import { useVehicleAccess } from "@/lib/composables/useVehicleAccess";
import { useFilters } from "@/lib/composables/useFilters.ts";
import { useVehicleFilter } from "@/lib/composables/useVehicleFilter.ts";
import { Spinner } from "@/components/ui/spinner";

const { data: notes, isLoading } = useNotes();

const { ownedVehicles } = useVehicleAccess();

const router = useRouter();

const typeFilters = [
  { type: "pinned", label: "Pinned" },
  { type: "own", label: "Own vehicles" },
] as const;
type NoteFilterTypes = (typeof typeFilters)[number]["type"];

const { searchQuery, activeTypes, isTypeActive, toggleType, clearAllFilters } = useFilters<NoteFilterTypes>({});

const vehicleIdFilter = ref<string | undefined>(undefined);
const vehicleFilter = useVehicleFilter(vehicleIdFilter);

const isOwnVehicle = (vehicleId: string) => ownedVehicles.value.some((v) => v.id === vehicleId);

/** How many notes each chip would leave — the denominator, so it ignores the chips themselves. */
const typeCounts = computed<Record<NoteFilterTypes, number>>(() => {
  const all = notes.value ?? [];
  return {
    pinned: all.filter((note) => note.pinned).length,
    own: all.filter((note) => isOwnVehicle(note.vehicleId)).length,
  };
});

const activeCount = computed(() => activeTypes.value.length + (vehicleFilter.isNarrowed.value ? 1 : 0));
const hasActiveFilters = computed(() => activeCount.value > 0 || !!searchQuery.value);

/** Search included — `clearAllFilters` empties it, matching the toolbar's Reset. */
function resetFilters() {
  clearAllFilters();
  vehicleIdFilter.value = undefined;
}

const filteredNotes = computed(() => {
  if (!notes.value) return [];

  return notes.value.filter((note) => {
    if (vehicleIdFilter.value && note.vehicleId !== vehicleIdFilter.value) return false;

    if (searchQuery.value) {
      const qr = searchQuery.value.toLowerCase();
      if (!note.title?.toLowerCase().includes(qr) && !note.content?.toLowerCase().includes(qr)) return false;
    }

    // Type filters
    if (activeTypes.value.length > 0) {
      const types = activeTypes.value;
      if (types.includes("pinned") && !note.pinned) return false;
      if (types.includes("own") && !isOwnVehicle(note.vehicleId)) return false;
    }

    return true;
  });
});
</script>

<template>
  <UContainer class="flex flex-1 flex-col gap-6 py-4 sm:py-6">
    <AppPageHeader title="Notes" description="Everything you've written down about your vehicles" />

    <AppToolbar
      v-model:search="searchQuery"
      search-label="Search notes"
      search-placeholder="Search notes"
      :active-count="activeCount"
      :result-count="notes ? filteredNotes.length : undefined"
      :result-noun="{ one: 'note', other: 'notes' }"
      :action="{ label: 'New note', to: { name: 'NoteNew' } }"
      @reset="resetFilters"
    >
      <template #filters>
        <AppToolbarFilter
          label="Vehicle"
          :summary="vehicleFilter.summary.value"
          :active="vehicleFilter.isNarrowed.value"
          width="w-52"
        >
          <template #default="{ close }">
            <VehicleFilterList :options="vehicleFilter.options.value" @select="close()" />
          </template>
        </AppToolbarFilter>
      </template>

      <template #chips>
        <AppFilterChipRow label="Filter notes">
          <AppFilterChip
            v-for="tf in typeFilters"
            :key="tf.type"
            :label="tf.label"
            :count="typeCounts[tf.type]"
            :muted="!typeCounts[tf.type]"
            :pressed="isTypeActive(tf.type)"
            @toggle="toggleType(tf.type)"
          />
        </AppFilterChipRow>
      </template>
    </AppToolbar>

    <div class="w-full">
      <!-- ── Loading skeletons ────────────────────────────────────── -->
      <div v-if="isLoading" class="flex flex-col">
        <Spinner />
      </div>

      <!-- ── Empty state ──────────────────────────────────────────── -->
      <UEmpty
        v-else-if="filteredNotes.length === 0"
        class="mt-6"
        title="No notes found"
        :description="
          hasActiveFilters ? 'Try adjusting your filters or search query.' : 'Get started by creating a new note'
        "
        :actions="[
          hasActiveFilters
            ? {
                label: 'Clear filters',
                onClick: resetFilters,
                color: 'neutral',
                variant: 'subtle',
              }
            : {
                label: 'Create your first note',
                variant: 'subtle',
                onClick: () => router.push({ name: 'NoteNew' }),
              },
        ]"
      />

      <!--      Notes list -->
      <NotesList v-if="filteredNotes && filteredNotes.length > 0" :notes="filteredNotes" />
    </div>
  </UContainer>
</template>
