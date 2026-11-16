<script setup lang="ts">
import NotesList from "@/components/notes/NotesList.vue";
import { useNotesByVehicleId } from "@/lib/queries/notes/note-queries.ts";
import EmptyHeader from "../../../components/ui/empty/EmptyHeader.vue";
import Button from "../../../components/ui/button/Button.vue";
import EmptyTitle from "../../../components/ui/empty/EmptyTitle.vue";
import EmptyDescription from "../../../components/ui/empty/EmptyDescription.vue";
import Empty from "../../../components/ui/empty/Empty.vue";
import Input from "../../../components/ui/input/Input.vue";
import Icon from "@/components/icons/Icon.vue";
import { computed } from "vue";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle.ts";
import { EmptyContent, EmptyMedia } from "@/components/ui/empty";
import { useFilters } from "@/lib/composables/useFilters.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";

const { currentVehicleId } = useCurrentVehicle();
const { data: notes, isLoading } = useNotesByVehicleId(currentVehicleId);

const { searchQuery, activeTypes, hasActiveFilters, clearAllFilters } = useFilters({});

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

const isMobile = useIsMobile();
</script>

<template>
  <UContainer class="flex flex-1 flex-col mb-12 py-4 sm:py-6">
    <!-- controls -->
    <div class="mb-6 flex w-full flex-col gap-4">
      <div class="flex w-full items-center justify-between gap-4">
        <Input
          v-model="searchQuery"
          type="text"
          icon="search"
          placeholder="Search notes..."
          class="flex-1 min-w-42 lg:max-w-96"
        />
        <UButton
          size="lg"
          variant="solid"
          :icon="AppIcons.plus"
          color="primary"
          class="sm:w-auto"
          :to="{ name: 'NoteNew' }"
        >
          {{ !isMobile ? "Create note" : "" }}</UButton
        >
      </div>
    </div>

    <template v-if="isLoading"> loading... </template>

    <template v-else>
      <!-- ── Empty state ──────────────────────────────────────────── -->
      <Empty v-if="!notes?.length" class="">
        <EmptyHeader>
          <EmptyMedia variant="icon" class="bg-note/10 text-note">
            <Icon name="notes" />
          </EmptyMedia>
          <EmptyTitle>No notes found</EmptyTitle>
          <EmptyDescription> Get started by creating a new note </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button v-if="hasActiveFilters" variant="outline" size="sm" @click="clearAllFilters"> Clear filters </Button>
        </EmptyContent>
      </Empty>

      <NotesList v-if="filteredNotes && filteredNotes.length > 0" :notes="filteredNotes" />
    </template>
  </UContainer>
</template>
