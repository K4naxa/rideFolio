<script setup lang="ts">
import { ref, useTemplateRef } from "vue";
import { useResizeObserver } from "@vueuse/core";
import Icon from "@/components/icons/Icon.vue";
import type { NoteView } from "@repo/validation";
import { formatDate } from "@/lib/utils/date.ts";

const props = defineProps<{
  note: NoteView;
}>();

const emit = defineEmits<{
  (e: "note-click", note: NoteView): void;
}>();

const preview = useTemplateRef<HTMLDivElement>("preview");
const previewContent = useTemplateRef<HTMLDivElement>("previewContent");
const isOverflowing = ref(false);

// Watch both the visible area and the content, including editor updates and text reflow.
useResizeObserver([preview, previewContent], () => {
  const element = preview.value;
  isOverflowing.value = !!element && element.scrollHeight > element.clientHeight;
});

const selectNote = (note: NoteView) => {
  emit("note-click", note);
};
</script>

<template>
  <AppCard
    @click="selectNote(props.note)"
    @keydown.enter="selectNote(props.note)"
    @keydown.space.prevent="selectNote(props.note)"
    padding="md"
    class="hover:bg-elevated group flex w-full cursor-pointer flex-col gap-1"
  >
    <!--      Header-->

    <span class="relative flex shrink-0 justify-between gap-4 font-medium">
      {{ props.note.title }}

      <Icon v-if="props.note.pinned" name="pin" class="text-primary absolute top-0 right-0 size-4" />
    </span>

    <!--
      Content: rendered through the same TipTap schema as the note editor, never as raw HTML.
      TipTap parses into an inert DOMParser document and keeps only schema nodes/attrs, so a shared
      note can't carry script (e.g. <img onerror>) into other group members' sessions.
      Cap rich text by height and fade the bottom only when content overflows.
      pointer-events-none keeps links inert and lets the card handle the click.
    -->
    <div
      v-if="props.note.content"
      ref="preview"
      class="text-muted pointer-events-none min-h-0 max-h-50 overflow-hidden text-sm"
      :class="{ 'note-preview-overflow': isOverflowing }"
    >
      <div ref="previewContent">
        <UEditor
          :model-value="props.note.content"
          :editable="false"
          :ui="{ base: 'text-sm! *:my-1 sm:px-0 [&_p]:leading-5 wrap-break-word' }"
        />
      </div>
    </div>

    <!--      footer-->
    <span class="text-muted pt-3 ml-auto text-xs mt-auto shrink-0">Last edited: {{ formatDate(note.updatedAt) }}</span>
  </AppCard>
</template>

<style scoped>
.note-preview-overflow {
  mask-image: linear-gradient(to bottom, #000 calc(100% - 1.5rem), transparent);
}
</style>
