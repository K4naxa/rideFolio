<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useActionOptions } from "@/lib/composables/useActionOptions.ts";
import { ref } from "vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const { actionOptions } = useActionOptions();

const isOpen = ref(false);
</script>

<template>
  <UPopover v-model:open="isOpen" :content="{ side: 'right', align: 'start' }">
    <UButton :icon="AppIcons.plus" label="Add activity" color="primary" variant="solid" block />

    <template #content>
      <div class="flex w-56 flex-col p-2">
        <UButton
          variant="ghost"
          color="primary"
          v-for="option in actionOptions"
          :key="option.label"
          :data-cy="option.cypressDataAttr"
          class="flex items-start gap-4 rounded px-3 py-2 text-left"
          @click="
            option.onClick();
            isOpen = false;
          "
        >
          <span :class="['flex items-center justify-center rounded p-2', option.iconBg]">
            <Icon :name="option.icon" :class="['size-5', option.iconColor]" />
          </span>
          <span class="flex flex-col">
            <span class="text-foreground/90 leading-tight font-medium">{{ option.label }}</span>
            <span class="text-muted-foreground text-sm leading-snug">{{ option.description }}</span>
          </span>
        </UButton>
      </div>
    </template>
  </UPopover>
</template>
