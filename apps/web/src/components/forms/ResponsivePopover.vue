<script setup lang="ts">
import { ref } from "vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";

import { Label } from "@/components/ui/label";

const isOpen = ref(false);

const props = defineProps<{
  title?: string;
  description?: string;
}>();

const isMobile = useIsMobile();

const close = () => {
  isOpen.value = false;
};

// Allow parent to call close() via template ref
defineExpose({ close, isOpen });
</script>

<template>
  <UDrawer handle-only v-if="isMobile" v-model:open="isOpen" :title="title" :description="description">
    <slot name="trigger" :close="close" :is-open="isOpen" />

    <template #body>
      <slot name="content" :close="close" :is-open="isOpen" />
    </template>

    <template #footer v-if="$slots.footer">
      <slot name="footer" :close="close" :is-open="isOpen" />
    </template>
  </UDrawer>

  <UPopover v-else v-model:open="isOpen">
    <slot name="trigger" :close="close" :is-open="isOpen" />

    <template #content>
      <slot name="header" :close="close" :is-open="isOpen">
        <div>
          <Label class="text-lg font-semibold">{{ props.title }}</Label>
          <p v-if="props.description" class="text-muted text-sm">{{ props.description }}</p>
        </div>
      </slot>

      <div class="flex-1">
        <slot name="content" :close="close" :is-open="isOpen" />
      </div>

      <div class="grid grid-cols-2 gap-4">
        <slot name="footer" :close="close" :is-open="isOpen" />
      </div>
    </template>
  </UPopover>
</template>
