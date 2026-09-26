<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { computed, type HTMLAttributes, ref } from "vue";
import type { DropdownMenuItem } from "@nuxt/ui";

interface Props {
  title?: string;
  items: DropdownMenuItem[];
  description?: string;
  triggerClass?: HTMLAttributes["class"];
  align?: "start" | "center" | "end";
  testId?: string;
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  align: "end",
  disabled: false,
});

const isMobile = useIsMobile();

/*
  Gate the open state rather than the trigger: UDrawer has no `disabled` prop, so a
  disabled menu whose trigger is also a link (quick link tiles) would otherwise open
  the drawer on every tap. Keeping the component mounted-but-inert lets callers toggle
  the menu on without remounting the trigger.
*/
const openState = ref(false);
const isOpen = computed({
  get: () => openState.value && !props.disabled,
  set: (value) => {
    if (!(value && props.disabled)) openState.value = value;
  },
});

/*
  Items carry an `action` callback across this codebase, but Nuxt UI's DropdownMenu only
  invokes `onSelect`. Map it here so both branches honour the same item shape. `hidden` is
  ours as well — Nuxt UI pipes items through `pickLinkProps` and drops keys it does not
  know, so a hidden item has to be filtered out before either surface renders it.
*/
const menuItems = computed(() =>
  props.items
    .filter((item) => !item.hidden)
    .map((item) => ({ ...item, onSelect: item.onSelect ?? ((event: Event) => item.action?.(event)) })),
);

defineSlots<{
  default?: () => void;
  header: (props: { close: () => void }) => void;
}>();
</script>

<template>
  <!-- Desktop DropdownMenu -->
  <UDropdownMenu
    :items="menuItems"
    v-if="!isMobile"
    v-model:open="isOpen"
    :disabled="props.disabled"
    :content="{ align: props.align }"
  >
    <slot>
      <UButton
        color="neutral"
        variant="ghost"
        square
        class="text-white"
        :class="props.triggerClass"
        :data-testid="props.testId"
      >
        <Icon name="dotsHorizontal" class="h-4 w-4" />
        <span class="sr-only">Open menu</span>
      </UButton>
    </slot>
    <template #content-top v-if="props.title || props.description">
      <div class="flex flex-col gap-1 px-2.5 pt-2">
        <h3 v-if="props.title" class="text-sm font-semibold text-default">{{ props.title }}</h3>
        <p v-if="props.description" class="text-xs text-muted">{{ props.description }}</p>
      </div>
    </template>
  </UDropdownMenu>

  <!-- Mobile Drawer -->
  <UDrawer
    v-else
    v-model:open="isOpen"
    handle-only
    :data-testid="props.testId"
    :title="props.title || 'Options'"
    :description="props.description ?? undefined"
  >
    <slot>
      <UButton square color="neutral" variant="ghost" :class="props.triggerClass" :data-testid="props.testId">
        <Icon name="dotsVertical" class="h-4 w-4" />
        <span class="sr-only">Open menu</span>
      </UButton>
    </slot>

    <template #header v-if="$slots.header">
      <slot :close="() => (isOpen = false)" name="header" />
    </template>

    <template #body>
      <div class="flex flex-col gap-1">
        <AppMenuRow
          v-for="item in menuItems"
          type="button"
          :disabled="item.disabled"
          :label="item.label ?? ''"
          :description="item.description ?? undefined"
          :icon="item.icon ?? undefined"
          :color="item.color ?? undefined"
          :key="item.label"
          @click="
            (event: Event) => {
              item.onSelect(event);
              isOpen = false;
            }
          "
        />
      </div>
    </template>
  </UDrawer>
</template>
