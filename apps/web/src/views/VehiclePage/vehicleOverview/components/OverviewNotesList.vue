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
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";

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
const isMobile = useIsMobile();
</script>

<template>
  <section class="w-full">
    <header class="flex shrink-0 items-center gap-2 pb-2">
      <h3>
        <!--        <LogTypeIcon type="notes" size="default" icon="notes" />-->
        Notes
      </h3>
      <span class="mono-data text-xs text-muted">{{ notes?.length || 0 }}</span>

      <div class="ml-auto flex items-center gap-2">
        <UButton
          label="All notes"
          :trailing-icon="AppIcons.chevronRight"
          :variant="isMobile ? 'link' : 'outline'"
          class="uppercase font-mono px3.5 rounded-md"
          color="info"
          size="md"
        />
      </div>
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

      <ul class="gaps-md grid w-full md:grid-cols-2 lg:grid-cols-3">
        <NoteItem
          v-for="note in notes?.slice(0, 3)"
          :key="note.id"
          :note="note"
          @note-click="handleNoteClick"
        />
      </ul>
    </div>
  </section>
</template>
