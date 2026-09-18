<script setup lang="ts">
import Spinner from "@/components/ui/spinner/Spinner.vue";
import FetchError from "@/components/ui/FetchError.vue";
import { useNotes } from "@/lib/queries/notes/note-queries";
import { useRouter } from "vue-router";
import type { NoteView } from "@repo/validation";
import { AppIcons } from "@/assets/AppIcons";
import { formatDateMonth } from "@/lib/utils/date";
import { useVehicleLookup } from "@/lib/composables/useVehicleDisplay";

const router = useRouter();
const { data: notes, isLoading, isError, isFetching, refetch } = useNotes();

function handleNoteClick(note: NoteView) {
  void router.push({ name: "NoteEdit", params: { id: note.id } });
}

const { getVehicleName } = useVehicleLookup();
</script>

<template>
  <AppCard class="flex min-h-0 flex-col w-full">
    <header class="flex shrink-0 justify-between gap-3 items-baseline">
      <AppIcons :icon="AppIcons.notes" class="size-5 text-notes" />
      <h3>Notes</h3>
    </header>

    <div v-if="isLoading" class="grid flex-1 place-items-center">
      <Spinner class="text-muted size-10" />
    </div>
    <FetchError v-else-if="isError" title="Failed to load notes" :refetch :isFetching />

    <UEmpty
      v-else-if="!notes || notes.length === 0"
      title="No notes yet"
      description="Jot down something about your vehicles."
    />
    <ul class="">
      <button
        v-for="note in notes"
        :key="note.id"
        class="flex py-2 w-full hover:bg-accented group gap-2 transition-colors"
        @click="handleNoteClick(note)"
      >
        <span class="">{{ note.title }}</span>
        <span class="ml-auto">{{ getVehicleName(note.vehicleId) }}</span>
        <span class="ml-4 text-muted text-sm">{{ formatDateMonth(note.updatedAt) }}</span>
      </button>
    </ul>
  </AppCard>
</template>
