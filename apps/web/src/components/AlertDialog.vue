<script setup lang="ts">
import { cn } from "@/lib/utils.ts";

const open = defineModel<boolean>("open", { default: false });

const props = defineProps<{
  title?: string;
  description?: string;
  contentClass?: string;
}>();

function close() {
  open.value = false;
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="title"
    :description="description"
    :dismissible="false"
    :ui="{
      content: cn('max-w-xl divide-none', props.contentClass),
      header: 'border-b border-default pb-1! ',
      body: 'flex-1 overflow-y-auto overscroll-contain py-3!',
      wrapper: 'flex-1 min-w-0',
    }"
    :close="false"
  >
    <slot name="trigger" />

    <template #body>
      <slot name="body" />
    </template>

    <template #footer>
      <div class="grid w-full grid-cols-2 justify-end gap-2 sm:flex">
        <slot name="footer" :close="close" />
      </div>
    </template>
  </UModal>
</template>
