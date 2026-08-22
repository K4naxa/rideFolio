<script setup lang="ts">
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import LogTypeIcon, { type LogIconType } from "@/components/icons/LogTypeIcon.vue";
import type { IconProps } from "@/components/icons/Icon.vue";
import { type HTMLAttributes, useSlots } from "vue";
import { cn } from "@/lib/utils.ts";
import { formatDateTime } from "@/lib/utils/date.ts";

import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import { AppIcons } from "@/assets/AppIcons.ts";

const open = defineModel<boolean>("open");

const props = withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    icon?: IconProps["name"];
    iconType?: LogIconType;
    /** Extra classes for the content surface (desktop dialog / mobile drawer). */
    contentClass?: HTMLAttributes["class"];
    /** Hide the close (X) button entirely. */
    hideClose?: boolean;
    /** Allow click-outside / esc to close. */
    dismissible?: boolean;

    // info
    date?: Date | string;
    vehicleId?: string;
  }>(),
  { dismissible: true },
);

const slots = useSlots();
const isMobile = useIsMobile();

const {
  name: vehicleName,
  url: vehicleUrl,
  subtitle: vehicleSubtitle,
} = useVehicleDisplay(() => props.vehicleId);
</script>

<template>
  <UModal
    v-if="!isMobile"
    v-model:open="open"
    :title="title"
    :description="description"
    :ui="{
      content: cn('max-w-xl ', props.contentClass),
      wrapper: 'flex-1 min-w-0',
      body: 'p-0! ',
    }"
    :close="false"
  >
    <slot name="trigger" />

    <template #actions>
      <slot name="actions" />
      <UButton color="neutral" variant="ghost" :icon="AppIcons.close" @click="open = false" />
    </template>

    <template #title>
      <div class="mr-auto flex items-end gap-2">
        <LogTypeIcon v-if="icon" :type="iconType" class="size-8" :icon="icon" />
        <h1 class="text-toned truncate text-lg">{{ props.title }}</h1>
      </div>
    </template>

    <template #body>
      <!-- Metadata strip -->
      <div
        v-if="props.vehicleId || props.date"
        class="text-muted flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-3 sm:px-6"
      >
        <RouterLink
          v-if="props.vehicleId && vehicleUrl"
          @click="open = false"
          :to="vehicleUrl"
          class="hover:text-foreground inline-flex min-w-0 flex-1 items-center gap-1.5 transition-colors"
        >
          <span class="text-toned truncate font-medium">{{ vehicleName }}</span>
          <span v-if="vehicleSubtitle" class="truncate">· {{ vehicleSubtitle }}</span>
        </RouterLink>

        <span v-if="props.date" class="shrink-0 items-center gap-1.5 font-mono text-sm">
          {{ formatDateTime(props.date) }}
        </span>
      </div>

      <!--      Content -->
      <AnimatedSize>
        <div class="space-y-4 px-4 py-3 sm:px-6">
          <slot name="body" />
        </div>
      </AnimatedSize>
    </template>

    <template v-if="slots.footer" #footer>
      <div class="px-4 py-3 sm:px-6">
        <slot name="footer" />
      </div>
    </template>
  </UModal>

  <UDrawer
    v-else
    v-model:open="open"
    :title="title"
    :description="description"
    handle-only
    :ui="{
      content: 'bottom-safe-area',
      container: 'gap-0 p-0',
      header: 'border-b border-default px-4 pb-3',
      body: 'px-4 py-2',
      /* `mx-0` cancels the theme's `-mx-4` bleed, which has nothing to cancel
         now that the container is `p-0`. */
      footer: 'mx-0 border-t border-default px-4 py-3',
      overlay: 'bg-black/50 backdrop-blur-sm',
    }"
  >
    <slot name="trigger" />
    <template #title>
      <div class="flex items-center justify-between gap-4">
        <div class="mr-auto flex items-end gap-2">
          <LogTypeIcon v-if="icon" :type="iconType" class="size-8" :icon="icon" />
          <h1 class="truncate text-lg">{{ props.title }}</h1>
        </div>

        <div class="ml-auto flex gap-2">
          <slot name="actions" />
          <UButton color="neutral" variant="ghost" :icon="AppIcons.close" @click="open = false" />
        </div>
      </div>
    </template>

    <template #body>
      <!-- Metadata strip -->
      <div
        v-if="props.vehicleId || props.date"
        class="text-muted flex flex-wrap items-center gap-x-3 gap-y-1 pb-4"
      >
        <RouterLink
          v-if="props.vehicleId && vehicleUrl"
          :to="vehicleUrl"
          class="hover:text-foreground inline-flex min-w-0 flex-1 items-center gap-1.5 text-sm transition-colors"
        >
          <span class="text-toned truncate font-medium">{{ vehicleName }}</span>
          <span v-if="vehicleSubtitle" class="truncate">· {{ vehicleSubtitle }}</span>
        </RouterLink>

        <span v-if="props.date" class="inline-flex shrink-0 items-center gap-1.5 font-mono text-sm">
          {{ formatDateTime(props.date) }}
        </span>
      </div>

      <!-- Content -->
      <AnimatedSize>
        <div class="space-y-4">
          <slot name="body" />
        </div>
      </AnimatedSize>
    </template>

    <template #footer v-if="slots.footer">
      <slot name="footer" />
    </template>
  </UDrawer>
</template>
