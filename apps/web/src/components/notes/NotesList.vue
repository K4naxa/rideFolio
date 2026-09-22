<script setup lang="ts">
import type { NoteView } from "@repo/validation";
import { computed, ref } from "vue";
import NoteItem from "@/components/notes/NoteItem.vue";

const props = defineProps<{ notes: NoteView[] }>();

const searchQuery = ref("");
const filteredNotes = computed(() => {
  if (!searchQuery.value) return props.notes;

  return props.notes.filter(
    (note) =>
      (note.title && note.title.toLowerCase().includes(searchQuery.value.toLowerCase())) ||
      (note.content && String(note.content).toLowerCase().includes(searchQuery.value.toLowerCase())),
  );
});
</script>
<template>
  <UPageColumns class="gap-6 space-y-6 xl:columns-4">
    <NoteItem :note="note" v-for="note in filteredNotes" :key="note.id" />
  </UPageColumns>
</template>
