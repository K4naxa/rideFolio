<script setup lang="ts">
import type { BaseTodo } from "@repo/validation";
import { useTemplateRef } from "vue";
import TodoItem from "@/features/todos/components/TodoItem.vue";
import { useScrollShadow } from "@nuxt/ui/composables";

const props = defineProps<{
  todos: BaseTodo[];
  canLoadMore: boolean;
  showVehicleName?: boolean;
}>();
const emit = defineEmits(["loadMore"]);

const wrapperEl = useTemplateRef("wrapper");
const { style } = useScrollShadow(wrapperEl);
</script>

<template>
  <div class="flex">
    <div ref="wrapper" class="scrollbar-thin flex flex-1 flex-col overflow-y-auto" :style="style">
      <ul class="divide-border divide-y">
        <TransitionGroup name="list">
          <TodoItem
            v-for="todo in props.todos"
            :todo="todo"
            :key="todo.id"
            :showVehicleName="showVehicleName"
            collapsible
          />

          <UButton
            variant="link"
            key="load-more"
            v-if="canLoadMore"
            class="w-full justify-center text-center"
            color="neutral"
            ref="loadMoreButton"
            @click="emit('loadMore')"
            label="Show more"
          />
        </TransitionGroup>
      </ul>
    </div>
  </div>
</template>
