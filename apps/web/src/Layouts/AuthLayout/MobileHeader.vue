<script setup lang="ts">
import NotificationTrigger from "@/components/notifications/NotificationTrigger.vue";
import Button from "@/components/ui/button/Button.vue";
import Icon from "@/components/icons/Icon.vue";
import { useRouter } from "vue-router";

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
</script>

<template>
  <Teleport to="#page-header-mobile" defer>
    <UDashboardNavbar
      :toggle="false"
      :ui="{
        root: 'lg:hidden h-(--ui-header-height) border-b-0',
        left: 'min-w-0 flex items-center gap-1',
        center: 'min-w-0 flex-1',
        right: 'flex items-center gap-1',
      }"
    >
      <template #leading>
        <slot name="leading">
          <Button v-if="showBack" variant="ghost" size="icon" aria-label="Go back" class="-ml-1" @click="handleBack">
            <Icon name="chevronLeft" class="size-5" />
          </Button>
          <NotificationTrigger v-else-if="showNotifications" />
        </slot>
      </template>

      <template #title>
        <slot name="title">
          <h1 v-if="title" class="truncate text-base leading-tight font-medium">
            {{ title }}
          </h1>
        </slot>
      </template>

      <template #right>
        <div class="flex items-center gap-2">
          <slot name="actions" />
        </div>
      </template>
    </UDashboardNavbar>
  </Teleport>
</template>
