<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import NoteItem from "@/components/notes/NoteItem.vue";
import Button from "@/components/ui/button/Button.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import FetchError from "@/components/ui/FetchError.vue";
import { useAllNotes } from "@/lib/queries/notes/note-queries";
import { useModalStore } from "@/stores/modal";
import type { Note } from "@repo/validation";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { RouterLink } from "vue-router";
import LogTypeIcon from "@/components/icons/LogTypeIcon.vue";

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
        <Button variant="link" size="sm" as-child class="text-muted-foreground h-auto p-0 text-xs">
          <RouterLink to="/notes" class="flex items-center gap-1">
            View all
            <Icon name="arrowRight" class="size-3" />
          </RouterLink>
        </Button>
      </div>
    </header>

    <div v-if="isLoading" class="grid h-32 place-items-center">
      <Spinner class="text-muted-foreground size-8" />
    </div>
    <FetchError v-else-if="isError" title="Failed to load notes" :refetch :isFetching />
    <Empty v-else-if="!notes || notes.length === 0" class="card">
      <EmptyHeader>
        <EmptyTitle> No notes yet </EmptyTitle>
        <EmptyDescription> Jot down something about your vehicles. </EmptyDescription>
      </EmptyHeader>
    </Empty>
    <ul v-else class="gaps-md grid grid-cols-1 md:grid-cols-2">
      <NoteItem v-for="note in notes.slice(0, MAX_ITEMS)" :key="note.id" :note="note" @note-click="handleNoteClick" />
    </ul>
  </section>
</template>
