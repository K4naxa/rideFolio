<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";

import { getTextSnippet } from "@/lib/utils/noteUtils";
import type { Note } from "@repo/validation";
import { formatDate } from "@/lib/utils/date.ts";

const props = defineProps<{
  note: Note;
}>();

const emit = defineEmits<{
  (e: "note-click", note: Note): void;
}>();

const selectNote = (note: Note) => {
  emit("note-click", note);
};
</script>
>

<template>
  <AppCard
    @click="selectNote(props.note)"
    @keydown.enter="selectNote(props.note)"
    @keydown.space.prevent="selectNote(props.note)"
    class="hover:bg-elevated/50 group flex w-full cursor-pointer flex-col gap-1 rounded border px-4 py-3 transition-colors"
  >
    <!--      Header-->

    <span class="text-xs mono-data text-muted">
      {{ formatDate(props.note.updatedAt) }}
    </span>
    <span class="relative flex justify-between gap-4 font-medium">
      {{ props.note.title }}

      <Icon
        v-if="props.note.pinned"
        name="pin"
        class="text-primary absolute top-0 right-0 size-4"
      />
    </span>

    <!--      Content-->
    <span
      v-if="props.note.content"
      class="text-muted line-clamp-5 overflow-hidden text-start text-sm break-all"
    >
      {{ getTextSnippet(String(note.content), 500) }}
    </span>

    <!--      footer-->
    <span class="text-muted mt-3 ml-auto text-xs"
      >Last edited: {{ formatDate(note.updatedAt) }}</span
    >
  </AppCard>
</template>
