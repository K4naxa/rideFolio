<script setup lang="ts">
import { type HTMLAttributes, onMounted, onUnmounted, ref, useTemplateRef } from "vue";
import Icon from "@/components/icons/Icon.vue";
import { cn } from "@/lib/utils.ts";

const props = defineProps<{ class?: HTMLAttributes["class"] }>();

const scrollContainer = useTemplateRef("scrollContainer");
const canScrollLeft = ref(false);
const canScrollRight = ref(false);

const checkScroll = () => {
  if (!scrollContainer.value) return;

  const { scrollLeft, scrollWidth, clientWidth } = scrollContainer.value;

  // Add a small threshold (1px) to handle floating point issues
  canScrollLeft.value = scrollLeft > 1;
  canScrollRight.value = scrollLeft < scrollWidth - clientWidth - 1;
};

// Debounced resize observer
let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  checkScroll();

  // Listen to scroll events
  scrollContainer.value?.addEventListener("scroll", checkScroll, { passive: true });

  // Watch for size changes
  resizeObserver = new ResizeObserver(checkScroll);
  if (scrollContainer.value) {
    resizeObserver.observe(scrollContainer.value);
  }
});

onUnmounted(() => {
  scrollContainer.value?.removeEventListener("scroll", checkScroll);
  resizeObserver?.disconnect();
});
</script>

<template>
  <div class="relative -mx-4 h-fit min-w-0 sm:-mx-6 lg:-mx-8">
    <!-- Left fade + chevron -->
    <Transition name="fade">
      <div
        v-if="canScrollLeft"
        class="pointer-events-none absolute top-0 left-0 z-10 flex h-full items-center"
      >
        <!-- Gradient fade -->
        <div
          class="from-background via-background/50 absolute inset-y-0 left-0 w-10 bg-linear-to-r to-transparent"
        />
        <!-- Chevron button -->
        <Icon name="chevronLeft" class="text-muted relative z-10 size-4" />
      </div>
    </Transition>

    <!-- Scrollable content -->
    <div
      ref="scrollContainer"
      class="scrollbar-none overflow-x-auto scroll-smooth px-4 sm:px-6 lg:px-8"
    >
      <div :class="cn('min-w-fit', props.class)">
        <slot />
      </div>
    </div>

    <!-- Right fade + chevron -->
    <Transition name="fade">
      <div
        v-if="canScrollRight"
        class="pointer-events-none absolute top-0 right-0 z-10 flex h-full items-center justify-end"
      >
        <!-- Gradient fade -->
        <div
          class="from-background via-background/50 absolute inset-y-0 right-0 w-10 bg-linear-to-l to-transparent"
        />
        <!-- Chevron button -->
        <Icon name="chevronRight" class="text-muted relative z-10 size-4" />
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.scrollbar-none {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.scrollbar-normal::-webkit-scrollbar {
  display: block;
  scrollbar-width: auto;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
