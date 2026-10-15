<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import type { NoteView } from "@repo/validation";
import { formatDate } from "@/lib/utils/date.ts";

const props = defineProps<{
  note: NoteView;
}>();

const emit = defineEmits<{
  (e: "note-click", note: NoteView): void;
}>();

const selectNote = (note: NoteView) => {
  emit("note-click", note);
};
</script>
>

<template>
  <AppCard
    @click="selectNote(props.note)"
    @keydown.enter="selectNote(props.note)"
    @keydown.space.prevent="selectNote(props.note)"
    padding="md"
    class="hover:bg-elevated group flex w-full cursor-pointer flex-col gap-1"
  >
    <!--      Header-->

    <span class="relative flex justify-between gap-4 font-medium">
      {{ props.note.title }}

      <Icon v-if="props.note.pinned" name="pin" class="text-primary absolute top-0 right-0 size-4" />
    </span>

    <!--
      Content: rendered through the same TipTap schema as the note editor, never as raw HTML.
      TipTap parses into an inert DOMParser document and keeps only schema nodes/attrs, so a shared
      note can't carry script (e.g. <img onerror>) into other group members' sessions.
      line-clamp can't span multiple block nodes, so the preview is capped at 5 lines by height and
      faded out instead. pointer-events-none keeps links inert and lets the card handle the click.
    -->
    <div
      v-if="props.note.content"
      class="text-muted pointer-events-none max-h-52 overflow-hidden text-sm mask-b-from-85%"
    >
      <UEditor
        :model-value="props.note.content"
        :editable="false"
        :ui="{ base: 'text-sm! *:my-1 sm:px-0 [&_p]:leading-5 wrap-break-word' }"
      />
    </div>

    <!--      footer-->
    <span class="text-muted pt-3 ml-auto text-xs mt-auto">Last edited: {{ formatDate(note.updatedAt) }}</span>
  </AppCard>
</template>
