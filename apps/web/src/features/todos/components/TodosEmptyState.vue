<script setup lang="ts">
import { computed } from "vue";
import { AppIcons } from "@/assets/AppIcons.ts";

/**
 * Every "there is nothing to show" case for a todo list, so the copy is written
 * once instead of once per page.
 *
 *  - `none`    nothing has ever been logged here
 *  - `allDone` there is history, but nothing is open
 *  - `noMatch` the search box excluded everything
 */
const props = defineProps<{
  variant: "none" | "allDone" | "noMatch";
  /** Quoted back to the user by `noMatch`. */
  searchQuery?: string;
  /** How many todos the `allDone` message can claim credit for. */
  completedTotal?: number;
}>();

const emit = defineEmits<{ create: [] }>();

const createAction = (variant: "solid" | "outline", color: "primary" | "neutral") => [
  {
    label: "New todo",
    variant,
    color,
    class: "px-3",
    onClick: () => emit("create"),
  },
];

const content = computed(() => {
  switch (props.variant) {
    case "allDone":
      return {
        icon: AppIcons.todo,
        title: "Nothing open",
        description: `All ${props.completedTotal ?? 0} todos are done.`,
        actions: createAction("outline", "neutral"),
      };
    case "noMatch":
      return {
        icon: AppIcons.search,
        title: `No todos match '${props.searchQuery}'`,
        description: undefined,
        actions: undefined,
      };
    default:
      return {
        icon: AppIcons.todo,
        title: "No todos yet",
        description: "The noise to chase, the thing you keep meaning to fix.",
        actions: createAction("solid", "primary"),
      };
  }
});
</script>

<template>
  <UEmpty
    :icon="content.icon"
    :title="content.title"
    :description="content.description"
    :actions="content.actions"
  />
</template>
