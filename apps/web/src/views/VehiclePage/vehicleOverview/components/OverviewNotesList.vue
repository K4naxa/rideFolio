<script lang="ts" setup>
import NoteItem from "@/components/notes/NoteItem.vue";
import FetchError from "@/components/ui/FetchError.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { useNotesByVehicleId } from "@/lib/queries/notes/note-queries";
import { useRouter } from "vue-router";
import type { NoteView } from "@repo/validation";

const { currentVehicleId } = useCurrentVehicle();

const {
  data: notes,
  isLoading: isNotesLoading,
  isError: isNotesError,
  isFetching,
  refetch,
} = useNotesByVehicleId(currentVehicleId);
function handleNoteClick(note: NoteView) {
  void router.push({ name: "NoteEdit", params: { id: note.id } });
}

const router = useRouter();
</script>

<template>
  <section class="w-full">
    <header class="flex shrink-0 items-center gap-2 pb-2">
      <LogTypeIcon type="note" class="size-8" icon="notes" />
      <h3>Notes</h3>
      <span class="mono-data text-xs text-muted">{{ notes?.length || 0 }}</span>

      <div class="ml-auto flex items-center gap-2">
        <ULink
          :to="currentVehicleId ? `/vehicles/${currentVehicleId}/notes` : '/notes'"
          class="text-sm flex items-center gap-1"
        >
          All notes <Icon name="chevronRight" class="h-fit" />
        </ULink>
      </div>
    </header>

    <div class="scrollbar-macos w-full min-w-0 overflow-x-auto">
      <div v-if="isNotesLoading" class="grid flex-1 place-items-center">
        <Spinner class="text-muted size-10" />
      </div>
      <FetchError v-else-if="isNotesError" title="Failed to load notes" :refetch :isFetching />

      <UEmpty
        v-else-if="!notes || notes.length === 0"
        title="No notes yet"
        description="Jot down something about your vehicles."
      />

      <ul class="gaps-md grid w-full md:grid-cols-2 lg:grid-cols-3">
        <NoteItem v-for="note in notes?.slice(0, 3)" :key="note.id" :note="note" @note-click="handleNoteClick" />
      </ul>
    </div>
  </section>
</template>
