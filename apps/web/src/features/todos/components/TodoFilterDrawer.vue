<script setup lang="ts">
import { computed, ref } from "vue";
import { AppIcons } from "@/assets/AppIcons.ts";
import Button from "@/components/ui/button/Button.vue";
import TodoFilterControls from "@/features/todos/components/TodoFilterControls.vue";
import type { TodoFilters } from "@/features/todos/composables/useTodoFilters.ts";

/**
 * The mobile half of the filtering story: the rail is desktop-only, so on a phone the
 * same controls live behind this trigger. Both write to the one `filters` instance the
 * page owns, so switching between them mid-session never loses a selection.
 */
const props = defineProps<{
  filters: TodoFilters;
  /** Page-level filters shown in the default slot, counted into the badge. */
  extraActiveCount?: number;
}>();

/** Cleared alongside the todo filters — the page owns whatever is in the slot. */
const emit = defineEmits<{ clear: [] }>();

const activeCount = computed(() => props.filters.activeCount + (props.extraActiveCount ?? 0));

function clearAll() {
  props.filters.clear();
  isOpen.value = false;
  emit("clear");
  close();
}

const isOpen = ref<boolean>(false);
</script>

<template>
  <UDrawer title="Filters" v-model:open="isOpen" handle-only>
    <UChip :show="activeCount > 0" :text="activeCount" size="3xl">
      <UButton
        color="neutral"
        active-color="primary"
        :active="activeCount > 0"
        size="lg"
        variant="outline"
        square
        aria-label="Filters"
        :icon="AppIcons.filter"
      />
    </UChip>

    <template #body>
      <div class="flex flex-col gap-4 md:w-sm">
        <!-- Page-specific filters — the all-vehicles page puts its vehicle picker here. -->
        <slot />
        <TodoFilterControls :filters="filters" />
      </div>
    </template>

    <template>
      <Button variant="outline" @click="clearAll()">Clear filters</Button>
    </template>
  </UDrawer>
</template>
