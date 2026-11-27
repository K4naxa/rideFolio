<script setup lang="ts">
import { useRouter } from "vue-router";
import { AppIcons } from "@/assets/AppIcons.ts";
import TodoDueSummary from "@/features/todos/components/TodoDueSummary.vue";
import TodoFilterDrawer from "@/features/todos/components/TodoFilterDrawer.vue";
import TodoSortSelect from "@/features/todos/components/TodoSortSelect.vue";
import type { TodoFilters } from "@/features/todos/composables/useTodoFilters.ts";

/**
 * Everything above a to-do list, shared by the vehicle page and the all-vehicles page.
 * It replaced a desktop side rail: the rail's due breakdown and due filters became the
 * due chips, and its sort moved into this row, so the list gets the full width.
 *
 * Desktop: search · page filters · sort · New to-do, then the due chips.
 * Phones: search · sheet (sort + page filters) · +, then the same chips, scrolling.
 *
 * The `filters` slot is the page's own filter (the all-vehicles page's vehicle picker). It
 * renders inline on desktop and inside the sheet on phones.
 */
const props = defineProps<{
  filters: TodoFilters;
  /** Scope the summary counts to one vehicle; omit for every vehicle. */
  vehicleId?: string;
  /** How many page-level filters in the slot are set, for the sheet's badge. */
  extraActiveCount?: number;
}>();

const search = defineModel<string>("search", { required: true });
const emit = defineEmits<{ clear: [] }>();

const router = useRouter();
</script>

<template>
  <div class="flex flex-col gap-4">
    <!--
      `lg` controls share a 40px height so the row reads as one bar. The create button is
      the page's one primary action, so it gets the accent; on phones its label is visually
      hidden but stays in the accessible name.
    -->
    <div class="flex items-center gap-2">
      <UInput
        v-model="search"
        aria-label="Search to-dos"
        type="text"
        size="lg"
        :leading-icon="AppIcons.search"
        placeholder="Search to-dos"
        class="min-w-0 flex-1 lg:max-w-sm"
      />

      <div class="hidden items-center gap-2 lg:flex">
        <slot name="filters" />
        <TodoSortSelect :filters="props.filters" class="w-48" />
      </div>

      <div class="lg:hidden">
        <TodoFilterDrawer
          :filters="props.filters"
          :extra-active-count="props.extraActiveCount"
          @clear="emit('clear')"
        >
          <template v-if="$slots.filters" #default>
            <slot name="filters" />
          </template>
        </TodoFilterDrawer>
      </div>

      <UButton
        size="lg"
        color="primary"
        variant="solid"
        class="shrink-0 max-sm:aspect-square max-sm:justify-center max-sm:px-2 lg:ml-auto"
        :icon="AppIcons.plus"
        @click="router.push({ name: 'TodoNew' })"
      >
        <span class="max-sm:sr-only">New to-do</span>
      </UButton>
    </div>

    <TodoDueSummary :filters="props.filters" :vehicle-id="props.vehicleId" />
  </div>
</template>
