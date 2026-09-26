<script setup lang="ts">
import { useActionOptions } from "@/lib/composables/useActionOptions.ts";
import { ref } from "vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const { actionOptions } = useActionOptions();

const isOpen = ref(false);

function choose(onClick: () => void) {
  onClick();
  isOpen.value = false;
}
</script>

<template>
  <UPopover v-model:open="isOpen">
    <UButton :icon="AppIcons.plus" label="New activity" color="primary" variant="solid" block />

    <template #content>
      <div class="flex w-fit flex-col gap-2 p-2">
        <div>
          <AppMenuRow
            v-for="option in actionOptions"
            :key="option.label"
            type="button"
            :data-testid="option.testid"
            @click="choose(option.onClick)"
            :icon="option.icon"
            :label="option.label"
            :icon-class="option.iconClass"
            :description="option.description"
          />
        </div>
        <USeparator />

        <AppMonoLabel class="px-2 text-2xs"> esc to close </AppMonoLabel>
      </div>
    </template>
  </UPopover>
</template>
