<!-- components/layout/MobilePageHeader.vue -->
<script setup lang="ts">
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import type { HTMLAttributes } from "vue";
import { useNotifications } from "@/lib/composables/useNotifications.ts";
import { cn } from "@/lib/utils.ts";
import NotificationTrigger from "@/components/notifications/NotificationTrigger.vue";

defineProps<{
  wrapperClass?: HTMLAttributes["class"];
  hideSidebarTrigger?: boolean;
  headerStyle?: HTMLAttributes["style"];
}>();

const isMobile = useIsMobile();

const { hasUnreadNotifications } = useNotifications();
</script>

<template>
  <header
    v-if="isMobile"
    class="sticky top-0 z-20 flex h-(--app-header-height) w-full items-center gap-2 border-none px-4"
    :class="cn('bg-background border-b', wrapperClass)"
    :style="headerStyle"
  >
    <!-- Left: always the sidebar trigger -->
    <div class="relative">
      <NotificationTrigger />

      <div v-if="hasUnreadNotifications" class="absolute top-1 right-1 flex size-2">
        <span class="relative flex size-2">
          <span class="bg-primary absolute inline-flex h-full w-full animate-ping rounded-full opacity-75" />
          <span class="bg-primary/90 relative inline-flex size-2 rounded-full" />
        </span>
      </div>
    </div>

    <!-- Center: page title or custom content -->
    <div v-bind="$attrs" class="flex min-w-0 flex-1 items-center">
      <slot />
    </div>
  </header>
</template>
