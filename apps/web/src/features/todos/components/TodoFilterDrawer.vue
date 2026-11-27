<script setup lang="ts">
import { computed, ref, useSlots } from "vue";
import { AppIcons } from "@/assets/AppIcons.ts";
import TodoSortSelect from "@/features/todos/components/TodoSortSelect.vue";
import type { TodoFilters } from "@/features/todos/composables/useTodoFilters.ts";

/**
 * The phone half of the toolbar. The due filters stay on screen as chips
 * (TodoDueSummary), so this sheet only holds what doesn't fit in the toolbar row: the
 * sort, and any page-level filter passed in the default slot (the all-vehicles page puts
 * its vehicle picker here). It writes to the same `filters` instance as the desktop
 * toolbar, so resizing mid-session never loses a selection.
 */
const props = defineProps<{
  filters: TodoFilters;
  /** Page-level filters shown in the default slot, counted into the badge. */
  extraActiveCount?: number;
}>();

/** Reset alongside the sort — the page owns whatever is in the slot. */
const emit = defineEmits<{ clear: [] }>();

const slots = useSlots();
const hasPageFilters = computed(() => Boolean(slots.default));
const title = computed(() => (hasPageFilters.value ? "Sort and filter" : "Sort"));

// A non-default sort counts too: it changes the list just as much as a filter does.
const activeCount = computed(
  () => (props.filters.sort === "due" ? 0 : 1) + (props.extraActiveCount ?? 0),
);

function clearAll() {
  props.filters.setSort("due");
  isOpen.value = false;
  emit("clear");
}

const isOpen = ref<boolean>(false);
</script>

<template>
  <UDrawer :title="title" v-model:open="isOpen" handle-only>
    <UChip :show="activeCount > 0" :text="activeCount" size="3xl">
      <UButton
        color="neutral"
        active-color="primary"
        :active="activeCount > 0"
        size="lg"
        variant="outline"
        square
        :aria-label="title"
        :icon="hasPageFilters ? AppIcons.filter : AppIcons.sort"
      />
    </UChip>

    <template #body>
      <div class="flex flex-col gap-4 md:w-sm">
        <slot />
        <div class="space-y-1.5">
          <!-- Same recipe as UFormField labels (vite.config.ts). -->
          <label for="todo-sort-sheet" class="text-default block text-sm font-medium">Sort by</label>
          <TodoSortSelect id="todo-sort-sheet" :filters="filters" class="w-full" />
        </div>
      </div>
    </template>

    <!-- Sheet footer: a quiet reset beside the confirming action, both full-size touch targets. -->
    <template #footer>
      <div class="grid grid-cols-2 gap-2">
        <UButton
          label="Reset"
          variant="subtle"
          color="neutral"
          size="xl"
          class="justify-center"
          :disabled="activeCount === 0"
          @click="clearAll()"
        />
        <UButton
          label="Done"
          color="primary"
          variant="solid"
          size="xl"
          class="justify-center"
          @click="isOpen = false"
        />
      </div>
    </template>
  </UDrawer>
</template>
