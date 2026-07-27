<script setup lang="ts">
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";
import DrawerHeader from "../../../../components/ui/drawer/DrawerHeader.vue";
import Icon from "@/components/icons/Icon.vue";
import DrawerDescription from "../../../../components/ui/drawer/DrawerDescription.vue";
import DrawerTitle from "../../../../components/ui/drawer/DrawerTitle.vue";
import { useActionOptions } from "@/lib/composables/useActionOptions.ts";
import { ref } from "vue";

const { actionOptions } = useActionOptions();

const isOpen = ref(false);
</script>

<template>
  <Drawer v-model:open="isOpen">
    <DrawerTrigger asChild>
      <button
        aria-label="Create new"
        class="bg-primary mx-auto flex size-12 items-center justify-center rounded-full shadow-lg transition-transform duration-100 active:scale-95"
      >
        <Icon name="plus" class="text-primary-foreground size-6" />
      </button>
    </DrawerTrigger>

    <DrawerContent>
      <DrawerHeader class="pb-1">
        <DrawerTitle class="text-lg">Create new</DrawerTitle>
        <DrawerDescription>What would you like to log?</DrawerDescription>
      </DrawerHeader>

      <div class="flex flex-col gap-3 px-4 pt-2 pb-6">
        <button
          v-for="option in actionOptions"
          :key="option.label"
          :data-cy="option.cypressDataAttr"
          class="flex items-start gap-4 py-2 text-left"
          @click="
            option.onClick();
            isOpen = false;
          "
        >
          <div :class="['flex items-center justify-center rounded p-3', option.iconBg]">
            <Icon :name="option.icon" :class="['size-5', option.iconColor]" />
          </div>
          <div>
            <p class="text-foreground leading-tight font-medium">{{ option.label }}</p>
            <p class="text-muted-foreground text-sm leading-snug">{{ option.description }}</p>
          </div>
        </button>
      </div>
    </DrawerContent>
  </Drawer>
</template>

<style scoped></style>
