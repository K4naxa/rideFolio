<!-- ResponsiveFormDialog.vue -->
<script setup lang="ts">
import { type IconProps } from "@/components/icons/Icon.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { useExtensionSafeDismiss } from "@/lib/composables/useExtensionSafeDismiss";
import type { HTMLAttributes } from "vue";
import { type LogIconType } from "@/components/icons/LogTypeIcon.vue";
import { cn } from "@/lib/utils.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

const open = defineModel<boolean>("open");

/** Class overrides merged over this component's own defaults, per surface slot. */
type UiOverrides = Partial<
  Record<"content" | "header" | "wrapper" | "title" | "body" | "footer", HTMLAttributes["class"]>
>;

interface Props {
  title: string;
  // Catergory label for the form, e.g. "Vehicle" or "Maintenance".
  eyebrow?: string;
  eyebrowClass?: HTMLAttributes["class"];
  description?: string;
  /** Optional icon shown next to the title */
  icon?: IconProps["name"];
  iconType?: LogIconType;
  /** Extra classes applied to the desktop modal content */
  contentClass?: HTMLAttributes["class"];
  hideFooter?: boolean;
  /** Remove body padding so slotted content can fill the surface edge-to-edge. */
  bleed?: boolean;
  /**
   * Label for the mobile header's primary action. Desktop keeps its own footer
   * buttons — this is only the page shell's single top-right action.
   */
  submitLabel?: string;
  /** `data-cy` for the mobile submit, so e2e can address it like the desktop one. */
  submitDataCy?: string;
  /** Per-slot class overrides, merged after the defaults. */
  ui?: UiOverrides;
}

const props = withDefaults(defineProps<Props>(), { submitLabel: "Save" });
const emit = defineEmits<{
  (e: "close"): void;
  /** Mobile only: the header action was pressed. Callers submit their own form. */
  (e: "submit"): void;
}>();

function handleOpenChange(value: boolean) {
  if (!value) emit("close");
}

const isMobile = useIsMobile();
const dismissGuard = useExtensionSafeDismiss();
</script>

<template>
  <main v-if="isMobile && open" class="surface-1 flex min-h-svh flex-1 flex-col bottom-safe-area gap-4">
    <header class="surface-0 sticky top-(--sticky-top) z-20 flex items-center gap-2.5 border-b px-5 py-2.5">
      <div class="flex min-w-0 items-center gap-2.5">
        <UBadge v-if="eyebrow || $slots.eyebrow" size="lg" :class="eyebrowClass" :label="eyebrow">
          <template #leading>
            <Icon :name="icon" v-if="icon" class="size-4" :icon="icon" />
          </template>
          <slot name="eyebrow">{{ eyebrow }}</slot>
        </UBadge>

        <UIcon :name="AppIcons.chevronRight" class="text-muted size-4" />
        <span class="truncate text-sm font-semibold">{{ title }}</span>
      </div>

      <div class="ml-auto flex shrink-0 items-center gap-1">
        <slot name="actions" />
        <slot name="headerActions" />

        <UButton variant="ghost" icon="i-lucide-x" color="neutral" aria-label="Back" @click="emit('close')" />
      </div>
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-x-0 top-full h-(--radius-xl) rounded-t-xl border border-b-0 border-default shadow-[0_0_0_100vmax_var(--ui-bg)] [clip-path:inset(0)]"
      />
    </header>

    <div :class="cn('flex flex-1 flex-col gap-4 px-5', bleed && 'gap-0 p-0')">
      <slot />
    </div>

    <div
      v-if="$slots.footer"
      class="mt-auto items-center justify-between gap-3 px-5 py-3 grid grid-cols-1 [&_button]:justify-center"
    >
      <slot name="footer" />
    </div>
  </main>

  <UModal
    v-else
    v-model:open="open"
    @update:open="handleOpenChange"
    :title="title"
    :description="description"
    :ui="{
      content: cn('max-w-xl divide-y-0', props.contentClass, bleed && 'overflow-hidden', props.ui?.content),
      overlay: ' backdrop-blur-sm',
      header: cn('flex items-start gap-4 border-b-0 px-6 pt-5 pb-4', props.ui?.header),
      wrapper: cn('flex min-w-0 flex-1 flex-col gap-1.5', props.ui?.wrapper),
      title: cn('flex min-w-0  items-center gap-2 ', props.ui?.title),
      body: bleed ? 'p-0' : cn('px-6 py-0!', !$slots.footer || (hideFooter && 'pb-6'), props.ui?.body),
      footer: cn('flex items-center gap-4  border-default px-6 py-4', props.ui?.footer),
    }"
    :content="dismissGuard"
    :close="false"
  >
    <template #title>
      <UBadge v-if="eyebrow || $slots.eyebrow" size="lg" :class="eyebrowClass" :label="eyebrow">
        <template #leading>
          <Icon :name="icon" v-if="icon" class="size-4" :icon="icon" />
        </template>
        <slot name="eyebrow">{{ eyebrow }}</slot>
      </UBadge>

      <UIcon :name="AppIcons.chevronRight" class="text-muted size-4" />
      <span class="truncate text-sm">{{ title }}</span>
    </template>

    <template #actions>
      <div class="ml-auto flex shrink-0 items-center gap-1">
        <slot name="actions" />
        <slot name="headerActions" />
        <UButton color="neutral" variant="ghost" :icon="AppIcons.close" aria-label="Close" @click="emit('close')" />
      </div>
    </template>

    <!--      Content -->
    <template #body>
      <slot />
    </template>

    <template v-if="$slots.footer && !hideFooter" #footer>
      <!-- The design parks a status line opposite the actions; without one the
           buttons keep the right edge to themselves. -->
      <span v-if="$slots.hint" class="mono-label min-w-0 flex-1 leading-relaxed">
        <slot name="hint" />
      </span>

      <div class="ml-auto flex gap-2">
        <slot name="footer" />
      </div>
    </template>
  </UModal>
</template>
