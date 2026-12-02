<script setup lang="ts">
/**
 * UnsavedChangesDialog — the prompt `useLeaveGuard` raises when a form with
 * unsaved changes is left. Presentational only: OverlayPage owns the guard.
 * Not for other confirmations; use ResponsiveDialog.
 *
 * A compact centered alert on every viewport rather than ResponsiveDialog's
 * sheet: it is a two-way question about the page underneath, and a sheet
 * would read as a new task. The title asks the question and the destructive
 * button repeats its verb, so the choice reads without the body. No close
 * button: Esc or a click outside means "Keep editing".
 */
import { computed } from "vue";

const props = defineProps<{
  open: boolean;
  /** What is being edited, e.g. "refill", to say exactly what would be lost. */
  subject?: string;
}>();

const emit = defineEmits<{ stay: []; discard: [] }>();

const description = computed(() =>
  props.subject ? `Your edits to this ${props.subject} haven't been saved.` : "Your edits haven't been saved.",
);
</script>

<template>
  <UModal
    :open="open"
    title="Discard changes?"
    :description="description"
    :close="false"
    :ui="{
      content: 'max-w-86 divide-y-0',
      header: 'flex-col items-start gap-0 px-6 pt-6 pb-0 sm:px-6 min-h-0',
      title: 'text-base font-semibold text-highlighted',
      description: 'mt-1 text-sm text-muted leading-relaxed',
      footer: 'grid grid-cols-2 gap-2.5 px-6 pt-6 pb-6 sm:px-6',
    }"
    @update:open="(value: boolean) => !value && emit('stay')"
  >
    <template #title> Discard changes? </template>

    <template #footer>
      <UButton label="Keep editing" size="lg" class="justify-center" @click="emit('stay')" />
      <UButton
        label="Discard"
        size="lg"
        color="error"
        variant="solid"
        class="justify-center"
        @click="emit('discard')"
      />
    </template>
  </UModal>
</template>
