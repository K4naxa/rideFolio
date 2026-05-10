<script setup lang="ts">
import NoteItem from "@/components/notes/NoteItem.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import FetchError from "@/components/ui/FetchError.vue";
import { useAllNotes } from "@/lib/queries/notes/note-queries";
import { useModalStore } from "@/stores/modal";
import type { Note } from "@repo/validation";
import LogTypeIcon from "@/components/icons/LogTypeIcon.vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const modalStore = useModalStore();
const { data: notes, isLoading, isError, isFetching, refetch } = useAllNotes();

function handleNoteClick(note: Note) {
  modalStore.onOpen("createNote", note.id);
}

const MAX_ITEMS = 4;
</script>

<template>
  <section class="flex min-h-0 flex-col">
    <header class="mb-1 flex items-center justify-between gap-2">
      <h2 class="mb-1 flex items-center gap-2">
        <LogTypeIcon type="notes" size="default" icon="notes" />
        Notes
      </h2>
      <div class="flex items-center gap-1">
        <UButton to="/notes" color="neutral" :trailing-icon="AppIcons.chevronRight" size="sm" variant="link">
          View all
        </UButton>
      </div>
    </header>

    <div v-if="isLoading" class="grid h-32 place-items-center">
      <Spinner class="text-muted-foreground size-8" />
    </div>
    <FetchError v-else-if="isError" title="Failed to load notes" :refetch :isFetching />

    <UEmpty
      v-else-if="!notes || notes.length === 0"
      title="No notes yet"
      description="Jot down something about your vehicles."
    />
    <ul v-else class="gaps-md grid grid-cols-1 md:grid-cols-2">
      <NoteItem v-for="note in notes.slice(0, MAX_ITEMS)" :key="note.id" :note="note" @note-click="handleNoteClick" />
    </ul>
  </section>
</template>
