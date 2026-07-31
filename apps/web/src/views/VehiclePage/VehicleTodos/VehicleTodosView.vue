<script setup lang="ts">
import { computed, ref } from "vue";
import { useModalStore } from "@/stores/modal";

import Icon from "@/components/icons/Icon.vue";
import TodoTable from "./components/TodoTable.vue";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { Spinner } from "@/components/ui/spinner";
import { useActiveTodos, useCompletedTodos } from "@/features/todos/queries/todo-queries.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import type { Todo } from "@repo/validation";

const { currentVehicleId } = useCurrentVehicle();
const {
  data: activeTodos,
  isLoading: activeIsLoading,
  isError: activeIsError,
  refetch: activeRefetch,
  isFetching: activeIsFetching,
} = useActiveTodos({
  vehicleId: () => currentVehicleId.value,
});

// Collapsed shows the last 3 months; expanded pulls the full history. Both are separate
// cache entries, so toggling back to the preview never re-fetches.
const showAllCompleted = ref(false);
const {
  data: completedTodos,
  total: completedTotal,
  isError: completedIsError,
  refetch: completedRefetch,
  isFetching: isFetchingCompleted,
} = useCompletedTodos({
  vehicleId: () => currentVehicleId.value,
  range: () => (showAllCompleted.value ? "all" : "recent"),
});

const modalStore = useModalStore();

const searchQuery = ref("");

function matchesSearch(todo: Todo) {
  if (!searchQuery.value) return true;
  const qr = searchQuery.value.toLowerCase();
  return (
    Boolean(todo.title?.toLowerCase().includes(qr)) ||
    Boolean(todo.description?.toLowerCase().includes(qr))
  );
}

const filteredActiveTodos = computed(() => (activeTodos.value ?? []).filter(matchesSearch));
const filteredCompletedTodos = computed(() => (completedTodos.value ?? []).filter(matchesSearch));

const filterOptions = ref([{ label: "Overdue", value: "overdue", disabled: false, active: false }]);
</script>

<template>
  <!--  Main wrapper that creates main container and a desktop rail to the right -->
  <div class="grid grid-cols-1 lg:grid-cols-[minMax(0,1fr)_20rem] max-w-wide mx-auto w-full">
    <!--    Main container-->
    <UContainer class="py-4 sm:py-6">
      <div class="mb-6 flex flex-col content-center justify-between gap-3">
        <div class="flex w-full items-center justify-between gap-4">
          <UInput
            v-model="searchQuery"
            aria-label="search"
            type="text"
            :leading-icon="AppIcons.search"
            placeholder="Search todos..."
            class="w-full max-w-96"
          />
          <div class="flex content-center justify-evenly gap-4">
            <UButton
              size="lg"
              class="flex-1 sm:w-auto"
              @click="modalStore.onOpen('createTodo')"
              aria-label="create Todo"
            >
              <Icon name="plus" />
              <span class="hidden md:block">New todo</span>
            </UButton>
          </div>
        </div>
      </div>

      <div class="relative">
        <!-- ── Loading skeletons ────────────────────────────────────── -->

        <!-- ── Empty states ──────────────────────────────────────────── -->
        <!--        No todos exist-->

        <!--        Completed exist, but 0 open-->

        <!--        Open todos section  -->
        <section>
          <!--          Loader -->
          <div v-if="activeIsLoading" class="flex flex-col">
            <Spinner class="mx-auto my-10" />
          </div>

          <!--          Error -->
          <FetchError
            v-else-if="activeIsError"
            :refetch="activeRefetch"
            title="Unable to load open todos"
          />

          <!--          Empty when no todos exist-->
          <UEmpty
            v-else-if="completedTotal === 0 && activeTodos?.length === 0"
            class=""
            title="No todos yet"
            description="The noise to chase, the thing you keep meaning to fix. "
            :icon="AppIcons.todo"
            :actions="[
              {
                label: 'New todo',
                variant: 'solid',
                color: 'primary',
                class: 'px-3',
                onClick: () => modalStore.onOpen('createTodo'),
              },
            ]"
          />

          <!--          Empty when no open todos exist-->
          <UEmpty
            v-else-if="completedTotal > 0 && activeTodos?.length === 0"
            class=""
            title="Nothing open"
            :description="`All ${completedTotal} todos for this vehicle are done.`"
            :icon="AppIcons.todo"
            :actions="[
              {
                label: 'New todo',
                variant: 'outline',
                color: 'neutral',
                class: 'px-3',
                onClick: () => modalStore.onOpen('createTodo'),
              },
            ]"
          />

          <!--          Empty for search filter -->
          <UEmpty
            v-else-if="
              searchQuery && filteredActiveTodos.length === 0 && filteredCompletedTodos.length === 0
            "
            :title="`No todos match '${searchQuery}'`"
          />

          <!--          Default content -->
          <template v-else>
            <AppMonoLabel class="text-brand">
              Open · {{ filteredActiveTodos?.length ?? "-" }}</AppMonoLabel
            >
            <TodoTable :todos="filteredActiveTodos" variant="normal" />
          </template>
        </section>

        <!--        Completed todos section-->
        <section
          v-if="
            (searchQuery && filteredCompletedTodos.length > 0) ||
            completedTotal > 0 ||
            completedIsError
          "
          class="mt-6"
        >
          <!--          Doesnt need loader as the section is invisible when nothing exists-->

          <FetchError
            v-if="completedIsError"
            :refetch="completedRefetch"
            title="Unable to load completed."
          />

          <template v-else>
            <header class="flex items-baseline justify-between gap-3">
              <AppMonoLabel>
                Completed · {{ showAllCompleted ? "all" : "last 3 months" }}
              </AppMonoLabel>
              <UButton
                variant="ghost"
                color="neutral"
                size="xs"
                :loading="isFetchingCompleted"
                class="mono-label uppercase text-2xs"
                @click="showAllCompleted = !showAllCompleted"
              >
                {{ showAllCompleted ? "Show less" : `Show all ${completedTotal}` }}
              </UButton>
            </header>

            <p
              v-if="!searchQuery && filteredCompletedTodos.length === 0"
              class="mt-6 text-dimmed text-center"
            >
              No completed todos from the last 90 days
            </p>

            <TodoTable v-else :todos="filteredCompletedTodos" variant="minimal" />
          </template>
        </section>
      </div>
    </UContainer>

    <aside
      class="[--rail-top:calc(var(--header-height,0px)+var(--vehicle-nav-height))] p-4 hidden lg:block lg:self-start sticky top-(--rail-top) h-[calc(100svh-var(--rail-top))] overflow-y-auto overscroll-contain rounded-none border-l space-y-6"
    >
      <section class="space-y-3">
        <SectionHeader> Workload </SectionHeader>

        <div class="grid grid-cols-[4rem_1fr] items-center">
          <AppMonoLabel>High</AppMonoLabel>
          <UProgress color="primary" :modelValue="22" />
        </div>
        <div class="grid grid-cols-[4rem_1fr] items-center">
          <AppMonoLabel color="neutral">Medium</AppMonoLabel>
          <UProgress color="info" :modelValue="18" />
        </div>
        <div class="grid grid-cols-[4rem_1fr] items-center">
          <AppMonoLabel>Low</AppMonoLabel>
          <UProgress :ui="{ indicator: 'bg-primary/30' }" :modelValue="60" />
        </div>
      </section>

      <section class="space-y-2">
        <SectionHeader>Filters</SectionHeader>
        <div class="flex flex-wrap gap-2 w-full">
          <UButton
            v-for="option in filterOptions"
            :key="option.value"
            :label="option.label"
            :value="option.value"
            :disabled="option.disabled"
            :active="option.active"
            variant="soft"
            color="neutral"
            activeColor="primary"
            activeVariant="solid"
            @click="option.active = !option.active"
            class="uppercase mono-label text-2xs"
          />
        </div>
      </section>
    </aside>
  </div>
</template>
