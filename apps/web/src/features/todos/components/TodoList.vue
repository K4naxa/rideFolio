<script setup lang="ts">
import type { BaseTodo } from "@repo/validation";
import { useTemplateRef } from "vue";
import TodoItem from "@/features/todos/components/TodoItem.vue";
import { useScrollShadow } from "@nuxt/ui/composables";
import { useIntersectionObserver } from "@vueuse/core";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";

const props = defineProps<{
  todos: BaseTodo[];
  canLoadMore: boolean;
  showVehicleName?: boolean;
  // Identity of the list's source (e.g. vehicleId). When it changes the whole
  // list cross-fades instead of animating every row in/out individually.
  groupKey?: string;
}>();
const emit = defineEmits(["loadMore"]);

const wrapperEl = useTemplateRef("wrapper");
const { style } = useScrollShadow(wrapperEl);

const sentinelEl = useTemplateRef("sentinel");

useIntersectionObserver(
  sentinelEl,
  ([entry]) => {
    if (isMobile.value) return;
    if (entry?.isIntersecting && props.canLoadMore) {
      emit("loadMore");
    }
  },
  {
    root: wrapperEl,
  },
);

const isMobile = useIsMobile();
</script>

<template>
  <div class="flex">
    <div ref="wrapper" class="scrollbar-thin relative flex flex-1 flex-col overflow-y-auto" :style="style">
      <Transition name="fade">
        <ul :key="groupKey" class="divide-border divide-y">
          <TransitionGroup name="list" :appear="false">
            <TodoItem
              v-for="todo in props.todos"
              :todo="todo"
              :key="todo.id"
              :showVehicleName="showVehicleName"
              collapsible
            />
          </TransitionGroup>
        </ul>
      </Transition>

      <!-- real element to observe, outside the TransitionGroup -->
      <div v-if="canLoadMore" ref="sentinel" class="flex justify-center">
        <UButton
          variant="link"
          color="neutral"
          class="w-full justify-center text-center"
          label="Show more"
          @click="emit('loadMore')"
        />
      </div>
    </div>
  </div>
</template>
