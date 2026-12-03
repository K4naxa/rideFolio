<script setup lang="ts">
/**
 * NoteSaveButton — the note form's submit. A note stays open after a save so
 * writing can go on, which leaves this button to report the result: "Saving…"
 * while the request runs, a check that draws itself on success, then a quiet
 * "Saved" for as long as nothing changes. With nothing to save it rests as a
 * dimmed status rather than an action, so an untouched note never offers one.
 *
 * Not for forms that close on save: there the closing confirms it, and a
 * plain UButton does.
 */
import { computed, onBeforeUnmount, ref, watch } from "vue";
import AppSpinner from "@/components/app/AppSpinner.vue";
import { cn } from "@/lib/utils.ts";

const props = defineProps<{
  isNew: boolean;
  /** Unsaved changes. Only then is there anything to save. */
  dirty: boolean;
  /** Runs the form's submit. Resolves once it is done, saved or not. */
  save: () => Promise<unknown>;
}>();

const saving = ref(false);
const justSaved = ref(false);
let settle: ReturnType<typeof setTimeout> | undefined;

async function onClick() {
  saving.value = true;
  try {
    await props.save();
  } finally {
    saving.value = false;
  }
  // A save that went through leaves the form clean. A failed or invalid one
  // leaves it dirty, and the form says why.
  if (props.dirty) return;
  justSaved.value = true;
  clearTimeout(settle);
  settle = setTimeout(() => (justSaved.value = false), 1600);
}

// Typing again ends the moment straight away.
watch(
  () => props.dirty,
  (dirty) => dirty && (justSaved.value = false),
);
onBeforeUnmount(() => clearTimeout(settle));

const state = computed(() => {
  if (saving.value) return "saving";
  if (props.dirty) return "dirty";
  if (justSaved.value) return "saved";
  return props.isNew ? "empty" : "clean";
});

const label = computed(
  () =>
    ({
      saving: "Saving…",
      dirty: props.isNew ? "Create" : "Save",
      saved: "Saved",
      clean: "Saved",
      empty: "Create",
    })[state.value],
);

const ariaLabel = computed(() => {
  if (state.value === "saving") return "Saving note";
  if (state.value === "saved" || state.value === "clean") return "Note saved";
  return props.isNew ? "Create note" : "Save note";
});

const active = computed(() => state.value === "dirty" || state.value === "saving");
</script>

<template>
  <!--
    Solid primary only while there is something to save. Otherwise it is ghost
    and disabled, reading as a status. Colors cross-fade between the two, and
    `disabled:opacity-100` keeps "Saving…" at full strength while it is locked.
  -->
  <UButton
    :color="active ? 'primary' : state === 'saved' ? 'success' : 'neutral'"
    :variant="active ? 'solid' : 'ghost'"
    :disabled="!dirty || saving"
    :aria-label="ariaLabel"
    :aria-busy="saving"
    :class="
      cn(
        'transition-colors duration-300 disabled:cursor-default disabled:opacity-100 motion-reduce:transition-none',
        state === 'clean' && 'text-muted',
        state === 'empty' && 'text-dimmed',
      )
    "
    @click="onClick"
  >
    <Transition
      mode="out-in"
      enter-active-class="transition duration-150 ease-out motion-reduce:transition-none"
      enter-from-class="translate-y-1 opacity-0"
      leave-active-class="transition duration-100 ease-in motion-reduce:transition-none"
      leave-to-class="-translate-y-1 opacity-0"
    >
      <span :key="label" class="flex items-center gap-1.5">
        <AppSpinner v-if="state === 'saving'" label="" />
        <svg
          v-else-if="state === 'saved' || state === 'clean'"
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="size-4 shrink-0"
        >
          <path d="M4 12.5l5 5L20 6.5" pathLength="1" :class="state === 'saved' && 'draw-check'" />
        </svg>
        {{ label }}
      </span>
    </Transition>
  </UButton>

  <!-- The label change on a focused button is not reliably announced. -->
  <span class="sr-only" aria-live="polite">{{ state === "saved" ? "Note saved" : "" }}</span>
</template>

<style scoped>
/* The check draws itself once the save lands, left stroke first. */
.draw-check {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: draw-check 320ms cubic-bezier(0.65, 0, 0.35, 1) 80ms forwards;
}

@keyframes draw-check {
  to {
    stroke-dashoffset: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .draw-check {
    animation: none;
    stroke-dashoffset: 0;
  }
}
</style>
