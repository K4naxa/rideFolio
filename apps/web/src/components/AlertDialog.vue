<script setup lang="ts">
const open = defineModel<boolean>("open", { default: false });

const props = withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    contentClass?: string;

    cancelText?: string;
    cancelVariant?: "solid" | "outline" | "soft" | "subtle" | "ghost" | "link";

    confirmText?: string;
    confirmVariant?: "solid" | "outline" | "soft" | "subtle" | "ghost" | "link";
    confirmColor?: "error" | "primary" | "secondary" | "success" | "info" | "warning" | "neutral";

    onConfirm: () => void | Promise<void>;
  }>(),
  {
    cancelText: "Cancel",
    cancelVariant: "outline",

    confirmText: "Confirm",
    confirmVariant: "solid",
    confirmColor: "error",
  },
);

const emits = defineEmits(["cancel"]);

function close() {
  open.value = false;
}

function handleCancel() {
  close();
  emits("cancel");
}

async function handleConfirm() {
  try {
    await props.onConfirm();
    close();
  } catch {
    // parent's error handling normally handles this
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="title"
    :description="description"
    :dismissible="false"
    :ui="{
      content: 'max-w-xl divide-none' + ' ' + props.contentClass,
      header: 'border-b border-default pb-1! ',
      body: 'flex-1 overflow-y-auto overscroll-contain py-3!',
      wrapper: 'flex-1 min-w-0',
    }"
    :close="false"
  >
    <slot name="trigger" />

    <template #body>
      <slot />
    </template>

    <template #footer>
      <div class="flex w-full flex-col gap-2 sm:flex-row sm:justify-end">
        <UButton
          :variant="cancelVariant"
          color="neutral"
          @click="handleCancel()"
          :label="cancelText"
          size="lg"
          class="w-full justify-center sm:w-auto"
        />
        <UButton
          :variant="props.confirmVariant"
          :color="props.confirmColor"
          :label="confirmText"
          loadingAuto
          @click="handleConfirm()"
          size="lg"
          class="w-full justify-center sm:w-auto"
        />
      </div>
    </template>
  </UModal>
</template>
