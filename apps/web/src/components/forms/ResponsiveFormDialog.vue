<!-- ResponsiveFormDialog.vue -->
<script setup lang="ts">
import { type IconProps } from "@/components/icons/Icon.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { useExtensionSafeDismiss } from "@/lib/composables/useExtensionSafeDismiss";
import type { HTMLAttributes } from "vue";
import LogTypeIcon, { type LogIconType } from "@/components/icons/LogTypeIcon.vue";
import { cn } from "@/lib/utils.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

const open = defineModel<boolean>("open");

interface Props {
  title: string;
  description?: string;
  /** Optional icon shown next to the title */
  icon?: IconProps["name"];
  iconType?: LogIconType;
  /** Extra classes applied to the desktop modal content */
  contentClass?: HTMLAttributes["class"];
  hideHeader?: boolean;
  hideFooter?: boolean;
  /** Remove body padding so slotted content can fill the surface edge-to-edge. */
  bleed?: boolean;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: "close"): void;
}>();

function handleOpenChange(value: boolean) {
  if (!value) emit("close");
}

const isMobile = useIsMobile();
const dismissGuard = useExtensionSafeDismiss();
</script>

<template>
  <UDrawer
    v-if="isMobile"
    v-model:open="open"
    @update:open="handleOpenChange"
    :description="description"
    handle-only
    :ui="{
      container: 'gap-0 p-0',
      header: 'border-b border-default px-4 pb-3',
      body: 'flex-1 overflow-y-auto overscroll-contain px-4 py-4',
      footer: 'border-t border-default px-4 py-3',
    }"
    :content="dismissGuard"
  >
    <template #title v-if="!hideHeader">
      <div class="flex w-full items-center gap-2">
        <LogTypeIcon v-if="icon" :type="iconType" class="size-8" :icon="icon" />
        <h1 class="truncate text-lg">{{ props.title }}</h1>

        <div class="ml-auto flex gap-2">
          <slot name="actions" />
          <UButton variant="ghost" color="neutral" :icon="AppIcons.close" @click="open = false" />
        </div>
      </div>
    </template>

    <!--      Content -->
    <template #body>
      <slot />

      <div v-if="!hideFooter && $slots.footer" class="mt-6 grid gap-2 [&_button]:justify-center">
        <slot name="footer" />
      </div>
    </template>
  </UDrawer>

  <UModal
    v-else
    v-model:open="open"
    @update:open="handleOpenChange"
    :title="hideHeader ? undefined : title"
    :description="hideHeader ? undefined : description"
    :ui="{
      content: cn('max-w-xl', props.contentClass, bleed && 'overflow-hidden'),
      wrapper: 'flex-1 min-w-0',
      overlay: 'bg-black/30 backdrop-blur-sm',
      header: hideHeader ? 'hidden' : undefined,
      body: bleed ? 'p-0' : undefined,
    }"
    :content="dismissGuard"
    :close="false"
  >
    <template v-if="!hideHeader" #actions>
      <slot name="actions" />
      <UButton color="neutral" variant="ghost" :icon="AppIcons.close" @click="open = false" />
    </template>

    <template v-if="!hideHeader" #title>
      <div class="flex items-center gap-2">
        <LogTypeIcon v-if="iconType" :type="iconType" :icon="icon" size="default" />
        {{ title }}
      </div>
    </template>

    <!--      Content -->
    <template #body>
      <slot />
    </template>

    <template v-if="$slots.footer && !hideFooter" #footer>
      <div class="ml-auto flex gap-2">
        <slot name="footer" />
      </div>
    </template>
  </UModal>
</template>
