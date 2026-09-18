<script setup lang="ts">
import { AppIcons } from "@/assets/AppIcons";
import AppMenuRow from "@/components/app/AppMenuRow.vue";
import { useActionOptions } from "@/lib/composables/useActionOptions.ts";
import { ref } from "vue";

const { actionOptions } = useActionOptions();

const isOpen = ref(false);
</script>

<template>
  <UDrawer v-model:open="isOpen" title="Create a new record" handle-only :ui="{ container: 'gap-2' }">
    <UButton
      aria-label="Create new activity"
      color="primary"
      variant="solid"
      size="xl"
      :icon="AppIcons.plus"
      class="size-12 justify-center rounded-full"
    />

    <template #body>
      <AppMenuRow
        v-for="option in actionOptions"
        :key="option.label"
        color="neutral"
        class="py-3"
        :label="option.label"
        :icon="option.icon"
        :icon-class="option.iconClass"
        :description="option.description"
        :data-testid="option.testid"
        @click="
          option.onClick();
          isOpen = false;
        "
      />
    </template>
  </UDrawer>
</template>

<style scoped></style>
