<!-- ResponsiveFormDialog.vue -->
<script setup lang="ts">
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogScrollContent,
  DialogTitle,
} from "@/components/ui/dialog";
import Dialog from "@/components/ui/dialog/Dialog.vue";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import Icon, { type IconProps } from "@/components/icons/Icon.vue";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import type { HTMLAttributes } from "vue";
import AnimatedSize from "@/components/ui/AnimatedSize.vue";
import LogTypeIcon, { type LogIconType } from "@/components/icons/LogTypeIcon.vue";

interface Props {
  open: boolean;
  title: string;
  description?: string;
  /** Optional icon shown next to the title */
  icon?: IconProps["name"];
  iconType?: LogIconType;
  /** Extra classes applied to the desktop DialogScrollContent */
  contentClass?: HTMLAttributes["class"];
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: "update:open", value: boolean): void;
  (e: "close"): void;
}>();

const isMobile = useIsMobile();

function handleOpenChange(value: boolean) {
  emit("update:open", value);
  if (!value) emit("close");
}
</script>

<template>
  <!-- Desktop: Dialog modal -->
  <template v-if="!isMobile">
    <Dialog :open="props.open" @update:open="handleOpenChange">
      <DialogScrollContent class="w-full max-w-lg" :class="contentClass">
        <DialogHeader>
          <DialogTitle>
            <LogTypeIcon v-if="icon" :type="iconType" size="default" :icon="props.icon" />

            {{ props.title }}
            <div v-if="$slots.headerActions" class="ml-auto flex items-center gap-2">
              <slot name="headerActions" />
            </div>
          </DialogTitle>
          <DialogDescription v-if="props.description">
            {{ props.description }}
          </DialogDescription>
        </DialogHeader>

        <div class="flex flex-col gap-4">
          <slot />
        </div>

        <DialogFooter>
          <slot name="footer" />
        </DialogFooter>
      </DialogScrollContent>
    </Dialog>
  </template>

  <!-- Mobile: Bottom sheet drawer -->
  <template v-else>
    <!--    dismissable is quick fix to resolve drawer closing when user interacts with the drawer during animation ( counted as click outside > triggers close ) -->
    <Drawer :open="props.open" @update:open="handleOpenChange" :dismissible="false">
      <DrawerContent hidePill scrollable>
        <!-- Scrollable body -->
        <AnimatedSize>
          <div class="flex min-h-0 flex-1 flex-col gap-6">
            <slot name="mobileHeader">
              <DrawerHeader class="-px-4 border-b text-left">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex flex-col gap-1">
                    <DrawerTitle class="flex items-center gap-2">
                      <LogTypeIcon v-if="icon" :type="iconType" size="default" :icon="props.icon" />
                      {{ props.title }}
                    </DrawerTitle>
                    <DrawerDescription v-if="props.description" class="text-left text-xs">
                      {{ props.description }}
                    </DrawerDescription>
                  </div>
                  <div class="flex shrink-0 items-center gap-1">
                    <slot name="headerActions" />
                    <Button variant="outline" size="icon-sm" class="shrink-0" @click="handleOpenChange(false)">
                      <Icon name="close" class="size-4" />
                    </Button>
                  </div>
                </div>
              </DrawerHeader>
            </slot>

            <div class="flex flex-1 flex-col gap-4 px-3">
              <slot />
            </div>
            <!--  Footer -->
            <div class="flex flex-col gap-2 px-3 [&>button]:w-full">
              <slot name="footer" />
            </div>
          </div>
        </AnimatedSize>
      </DrawerContent>
    </Drawer>
  </template>
</template>
