<script setup lang="ts">
import NotesList from "@/components/notes/NotesList.vue";
import { useNotesByVehicleId } from "@/lib/queries/notes/note-queries.ts";
import EmptyHeader from "../../../components/ui/empty/EmptyHeader.vue";
import Button from "../../../components/ui/button/Button.vue";
import EmptyTitle from "../../../components/ui/empty/EmptyTitle.vue";
import EmptyDescription from "../../../components/ui/empty/EmptyDescription.vue";
import Empty from "../../../components/ui/empty/Empty.vue";
import Icon from "@/components/icons/Icon.vue";
import { computed } from "vue";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle.ts";
import { EmptyContent, EmptyMedia } from "@/components/ui/empty";
import { useFilters } from "@/lib/composables/useFilters.ts";
import AppToolbar from "@/components/app/toolbar/AppToolbar.vue";
import AppFilterChip from "@/components/app/toolbar/AppFilterChip.vue";
import AppFilterChipRow from "@/components/app/toolbar/AppFilterChipRow.vue";

const { currentVehicleId } = useCurrentVehicle();
const { data: notes, isLoading } = useNotesByVehicleId(currentVehicleId);

const { searchQuery, activeTypes, isTypeActive, toggleType, hasActiveFilters, clearAllFilters } = useFilters<"pinned">(
  {},
);

const pinnedCount = computed(() => (notes.value ?? []).filter((note) => note.pinned).length);

const filteredNotes = computed(() => {
  if (!notes.value) return [];

  return notes.value.filter((note) => {
    if (searchQuery.value) {
      const qr = searchQuery.value.toLowerCase();
      if (!note.title?.toLowerCase().includes(qr) && !note.content?.toLowerCase().includes(qr)) return false;
    }

    // Type filters
    if (activeTypes.value.length > 0) {
      const types = activeTypes.value;
      if (types.includes("pinned") && !note.pinned) return false;
    }

    return true;
  });
});
</script>

<template>
  <UContainer class="flex flex-1 flex-col gap-6 py-4 pb-12 sm:py-6">
    <AppToolbar
      v-model:search="searchQuery"
      search-label="Search notes"
      search-placeholder="Search notes"
      :active-count="activeTypes.length"
      :action="{ label: 'New note', to: { name: 'NoteNew' } }"
      @reset="clearAllFilters"
    >
      <template #chips>
        <AppFilterChipRow label="Filter notes">
          <AppFilterChip
            label="Pinned"
            :count="pinnedCount"
            :muted="!pinnedCount"
            :pressed="isTypeActive('pinned')"
            @toggle="toggleType('pinned')"
          />
        </AppFilterChipRow>
      </template>
    </AppToolbar>

    <template v-if="isLoading"> loading... </template>

    <template v-else>
      <!-- ── Empty state ──────────────────────────────────────────── -->
      <Empty v-if="!filteredNotes.length" class="">
        <EmptyHeader>
          <EmptyMedia variant="icon" class="bg-note/10 text-note">
            <Icon name="notes" />
          </EmptyMedia>
          <EmptyTitle>No notes found</EmptyTitle>
          <EmptyDescription>
            {{
              hasActiveFilters ? "Try adjusting your filters or search query." : "Get started by creating a new note"
            }}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button v-if="hasActiveFilters" variant="outline" size="sm" @click="clearAllFilters"> Clear filters </Button>
        </EmptyContent>
      </Empty>

      <NotesList v-else :notes="filteredNotes" />
    </template>
  </UContainer>
</template>
