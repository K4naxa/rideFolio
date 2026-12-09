<script setup lang="ts">
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import { useNoteDelete } from "@/lib/queries/notes/note-mutations";
import { formatDateTime } from "@/lib/utils/date.ts";
import type { NoteView } from "@repo/validation";

const props = defineProps<{
  note: NoteView;
}>();

const emit = defineEmits<{
  (e: "deleted"): void;
}>();

const isOpen = defineModel<boolean>("open", { required: true });

const { mutateAsync: deleteNote } = useNoteDelete();

async function handleConfirmDelete() {
  await deleteNote({ noteId: props.note.id, vehicleId: props.note.vehicleId });
  isOpen.value = false;
  emit("deleted");
}

const { name: vehicleName } = useVehicleDisplay(props.note.vehicleId);
</script>

<template>
  <AlertDialog
    v-model:open="isOpen"
    :onConfirm="handleConfirmDelete"
    title="Delete note"
    confirmText="Delete note"
    confirmColor="error"
  >
    <div class="flex flex-col gap-4" data-testid="note-delete-dialog">
      <p class="text-sm text-default sm:text-base">Are you sure you want to delete this note?</p>

      <!-- Contextual data block so the user knows exactly what they are deleting -->
      <div class="flex flex-col gap-1.5 rounded-lg border border-default bg-muted p-3 text-sm text-muted">
        <div v-if="props.note.title"><span class="font-medium">Title:</span> {{ props.note.title }}</div>
        <div><span class="font-medium">Vehicle:</span> {{ vehicleName }}</div>
        <div v-if="props.note.updatedAt">
          <span class="font-medium">Last edited:</span> {{ formatDateTime(props.note.updatedAt) }}
        </div>
      </div>

      <p class="text-sm text-muted">This will permanently remove the note. This action cannot be undone.</p>
    </div>
  </AlertDialog>
</template>
