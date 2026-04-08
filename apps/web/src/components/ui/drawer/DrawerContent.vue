<script lang="ts" setup>
import type { DialogContentEmits, DialogContentProps } from "reka-ui";
import { useForwardPropsEmits } from "reka-ui";
import { type HTMLAttributes } from "vue";
import { DrawerContent, DrawerPortal } from "vaul-vue";
import { cn } from "@/lib/utils";
import DrawerOverlay from "./DrawerOverlay.vue";

defineOptions({
  inheritAttrs: false,
});

const props = defineProps<
  DialogContentProps & {
    class?: HTMLAttributes["class"];
    scrollable?: boolean;
    hidePill?: boolean;
    dismissFromPill?: boolean;
  }
>();
const emits = defineEmits<DialogContentEmits>();

const forwarded = useForwardPropsEmits(props, emits);
</script>

<template>
  <DrawerPortal>
    <DrawerOverlay />

    <DrawerContent
      data-slot="drawer-content"
      v-bind="{ ...$attrs, ...forwarded }"
      :class="
        cn(
          'group/drawer-content bg-card fixed z-50 flex h-auto flex-col rounded-t-lg',
          'data-[vaul-drawer-direction=top]:inset-x-0 data-[vaul-drawer-direction=top]:top-0 data-[vaul-drawer-direction=top]:mb-24 data-[vaul-drawer-direction=top]:max-h-[90vh] data-[vaul-drawer-direction=top]:rounded-b-lg',
          'data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:mt-24 data-[vaul-drawer-direction=bottom]:max-h-[90vh] data-[vaul-drawer-direction=bottom]:rounded-t-lg',
          'data-[vaul-drawer-direction=right]:inset-y-0 data-[vaul-drawer-direction=right]:right-0 data-[vaul-drawer-direction=right]:w-3/4 data-[vaul-drawer-direction=right]:sm:max-w-sm',
          'data-[vaul-drawer-direction=left]:inset-y-0 data-[vaul-drawer-direction=left]:left-0 data-[vaul-drawer-direction=left]:w-3/4 data-[vaul-drawer-direction=left]:sm:max-w-sm',
          'pb-[max(env(safe-area-inset-bottom),1rem)]',
          props.class,
        )
      "
    >
      <!-- Normal pill for when whole content is draggable.-->
      <div
        :class="
          cn(
            'mx-auto mt-4 hidden h-2 shrink-0 rounded-full bg-(--surface-3) group-data-[vaul-drawer-direction=bottom]/drawer-content:block',
            props.hidePill && 'hidden!',
            props.dismissFromPill ? 'w-16' : 'w-28',
          )
        "
      />

      <!-- When dismissFromPill is true, the content is draggable from the pill only, and the rest of the content should not interfere with dragging . -->
      <!-- Mostly used in forms-->
      <div
        :style="dismissFromPill ? 'touch-action: pan-y' : undefined"
        :data-vaul-no-drag="dismissFromPill ? '' : undefined"
        class="scrollbar-none 3 flex min-h-0 flex-1 flex-col overflow-hidden"
        :class="props.scrollable ? 'overflow-y-auto overscroll-contain' : undefined"
      >
        <slot />
      </div>
    </DrawerContent>
  </DrawerPortal>
</template>
