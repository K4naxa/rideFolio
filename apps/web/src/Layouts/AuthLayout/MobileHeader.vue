<script setup lang="ts">
import NotificationTrigger from "@/components/notifications/NotificationTrigger.vue";
import Button from "@/components/ui/button/Button.vue";
import Icon from "@/components/icons/Icon.vue";
import { useRouter } from "vue-router";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useSlots } from "vue";

interface Props {
  title?: string;
  showBack?: boolean;
  backTo?: string;
  showNotifications?: boolean;
}

const props = defineProps<Props>();

const router = useRouter();

function handleBack() {
  if (props.backTo) {
    router.push(props.backTo);
    return;
  }
  if (window.history.length > 1) {
    router.back();
  } else {
    router.push("/dashboard");
  }
}

const isMobile = useIsMobile();
const slots = useSlots();
</script>

<template>
  <Teleport v-if="isMobile" to="#page-header-mobile" defer>
    <div class="flex h-fit items-center gap-2 px-3 sm:px-4">
      <div v-if="slots.leading || showBack || showNotifications" class="flex items-center gap-1">
        <slot name="leading">
          <Button v-if="showBack" variant="ghost" size="icon" aria-label="Go back" class="-ml-1" @click="handleBack">
            <Icon name="chevronLeft" class="size-5" />
          </Button>
          <NotificationTrigger v-else-if="showNotifications" />
        </slot>
      </div>

      <div v-if="props.title || slots.title" class="flex items-center gap-2">
        <slot name="title">
          <h1 v-if="title" class="truncate text-lg leading-tight font-medium">
            {{ title }}
          </h1>
        </slot>
      </div>

      <div v-if="slots.actions" class="ml-auto flex w-fit items-center gap-2">
        <slot name="actions" />
      </div>
    </div>
  </Teleport>
</template>
