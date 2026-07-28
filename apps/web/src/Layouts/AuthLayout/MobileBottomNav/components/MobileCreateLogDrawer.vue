<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useActionOptions } from "@/lib/composables/useActionOptions.ts";
import { ref } from "vue";

const { actionOptions } = useActionOptions();

const isOpen = ref(false);
</script>

<template>
  <UDrawer v-model:open="isOpen" title="New activity" :ui="{ container: 'gap-2' }">
    <button
      aria-label="Create new"
      class="bg-primary mx-auto flex size-12 items-center justify-center rounded-full shadow-lg transition-transform duration-100 active:scale-95"
    >
      <Icon name="plus" class="text-primary-foreground size-6" />
    </button>

    <template #body>
      <ul>
        <button
          v-for="option in actionOptions"
          :key="option.label"
          :data-cy="option.cypressDataAttr"
          class="flex items-center gap-4 py-3 px-2.5 rounded-lg active:bg-accent w-full"
          @click="
            option.onClick();
            isOpen = false;
          "
        >
          <!--          <div class="grid size-9 shrink-0 place-items-center rounded-lg" :class="option.iconBg">-->
          <!--            <Icon :name="option.icon" class="size-5 text-toned" :class="option.iconColor" />-->
          <!--          </div>-->
          <Icon :name="option.icon" class="size-5 text-toned" />
          <span class="font-medium">{{ option.label }}</span>
        </button>
      </ul>
    </template>
    <template #footer>
      <UButton
        variant="outline"
        color="info"
        label="Cancel"
        class="justify-center text-toned border-muted"
        size="xl"
      />
    </template>
  </UDrawer>
</template>

<style scoped></style>
