<script lang="ts" setup>
import Icon from "@/components/icons/Icon.vue";
import NoteItem from "@/components/notes/NoteItem.vue";
import Button from "@/components/ui/button/Button.vue";
import FetchError from "@/components/ui/FetchError.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { useVehicleNotes } from "@/lib/queries/notes/note-queries";
import { useModalStore } from "@/stores/modal";
import type { Note } from "@repo/validation";
import { RouterLink } from "vue-router";
import LogTypeIcon from "@/components/icons/LogTypeIcon.vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const { currentVehicleId } = useCurrentVehicle();

const {
  data: notes,
  isLoading: isNotesLoading,
  isError: isNotesError,
  isFetching,
  refetch,
} = useVehicleNotes(currentVehicleId);
function handleNoteClick(note: Note) {
  modalStore.onOpen("createNote", note.id);
}

const modalStore = useModalStore();
</script>

<template>
  <section class="w-full">
    <header class="flex shrink-0 items-center justify-between gap-2 py-2">
      <h2 class="mb-1 flex items-center gap-2">
        <LogTypeIcon type="notes" size="default" icon="notes" />
        Notes
      </h2>

      <UButton
        @click="modalStore.onOpen('createNote')"
        color="neutral"
        variant="ghost"
        size="sm"
        class="shrink-0"
        :icon="AppIcons.plus"
      />
    </header>

    <div class="scrollbar-macos w-full min-w-0 overflow-x-auto">
      <div v-if="isNotesLoading" class="grid flex-1 place-items-center">
        <Spinner class="text-muted-foreground size-10" />
      </div>
      <FetchError v-else-if="isNotesError" title="Failed to load notes" :refetch :isFetching />

      <UEmpty
        v-else-if="!notes || notes.length === 0"
        title="No notes yet"
        description="Jot down something about your vehicles."
      />

      <ul class="gaps-md grid w-full md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <NoteItem v-for="note in notes?.slice(0, 4)" :key="note.id" :note="note" @note-click="handleNoteClick" />

        <Button v-if="notes && notes.length > 4" variant="link" size="sm" asChild class="mr-auto">
          <RouterLink :to="`/vehicles/${currentVehicleId}/notes`" class="flex items-center gap-1">
            View all vehicle notes
            <Icon name="arrowRight" class="size-4" />
          </RouterLink>
        </Button>
      </ul>
    </div>
  </section>
</template>
