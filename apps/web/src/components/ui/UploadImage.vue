<script lang="ts" setup>
import { onBeforeUnmount, ref, watch } from "vue";
import Button from "./button/Button.vue";
import Icon from "../icons/Icon.vue";

interface Props {
  value?: File | string | null | undefined;
  title: string;
  disabled?: boolean;
  variant?: "default" | "compact";
  className?: string;
  dataCy?: string;
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  variant: "default",
  className: "",
});
const emit = defineEmits<{ (e: "change", file: File | null): void }>();

const previewUrl = ref<string | null>(null);
const isDragging = ref<boolean>(false);
const inputRef = ref<HTMLInputElement | null>(null);

let objectUrl: string | null = null;

watch(
  () => props.value,
  (val) => {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }

    if (val instanceof File) {
      objectUrl = URL.createObjectURL(val);
      previewUrl.value = objectUrl;
    } else if (typeof val === "string") {
      previewUrl.value = val;
    } else {
      previewUrl.value = null;
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (objectUrl) URL.revokeObjectURL(objectUrl);
});

// Handlers
const handleFileChange = (file: File | null) => emit("change", file);

const handleRemoveImage = (e: MouseEvent) => {
  e.stopPropagation();
  emit("change", null);
  if (inputRef.value) inputRef.value = null;
};

const handleDrop = (e: DragEvent) => {
  e.preventDefault();
  isDragging.value = false;
  const file = e.dataTransfer?.files?.[0] || null;
  handleFileChange(file);
};
const handleDragOver = (e: DragEvent) => {
  e.preventDefault();
  isDragging.value = true;
};

const handleDragLeave = () => (isDragging.value = false);

const handleClick = () => {
  if (!props.disabled) inputRef.value?.click();
};
</script>
<template>
  <div :class="['space-y-2', props.className]">
    <div
      :class="[
        'relative rounded-xl border-2 border-dashed text-center transition-all duration-200 select-none',
        variant === 'compact' ? 'p-3' : 'p-4',
        isDragging ? 'border-primary bg-primary/8' : 'border-border',
        !props.disabled &&
          'hover:border-primary/60 hover:bg-muted/40 focus-visible:border-primary focus-visible:ring-primary/30 cursor-pointer focus-visible:ring-2',
        props.disabled && 'cursor-not-allowed opacity-50',
      ]"
      tabindex="0"
      role="button"
      @drop="handleDrop"
      @dragover="handleDragOver"
      @dragleave="handleDragLeave"
      @click="handleClick"
      @keydown.enter.prevent="handleClick"
      @keydown.space.prevent="handleClick"
    >
      <!-- Hidden input -->
      <input
        ref="inputRef"
        type="file"
        accept="image/*"
        class="hidden"
        :disabled="props.disabled"
        :data-cy="props.dataCy"
        @change="handleFileChange(($event.target as HTMLInputElement).files?.[0] || null)"
      />

      <!-- Preview -->
      <template v-if="previewUrl">
        <div class="group relative">
          <img
            :src="previewUrl"
            alt="Image preview"
            :class="[
              'mx-auto w-auto rounded-lg shadow-md',
              variant === 'compact' ? 'max-h-32' : 'max-h-64',
            ]"
          />
          <Button
            v-if="!props.disabled"
            variant="destructive"
            size="icon-sm"
            type="button"
            aria-label="Remove image"
            class="absolute top-1.5 right-1.5 size-6 rounded-full opacity-0 shadow-md transition-opacity group-hover:opacity-100 [@media(hover:none)]:opacity-100"
            @click="handleRemoveImage"
          >
            <Icon name="close" class="size-3" />
          </Button>
        </div>
      </template>

      <!-- Placeholder -->
      <template v-else>
        <!-- Compact: horizontal layout -->
        <div v-if="variant === 'compact'" class="flex items-center gap-3">
          <div class="bg-muted flex size-9 shrink-0 items-center justify-center rounded-full">
            <Icon name="camera" class="text-muted-foreground size-4" />
          </div>
          <div class="text-left">
            <p class="text-foreground text-sm font-medium">
              <span class="text-primary underline-offset-2 hover:underline">{{ props.title }}</span>
            </p>
            <p class="text-muted-foreground text-xs">JPG, PNG, GIF, WEBP · max 5 MB</p>
          </div>
        </div>

        <!-- Default: vertical layout -->
        <div v-else class="flex flex-col items-center gap-2">
          <div class="bg-muted flex size-12 items-center justify-center rounded-full">
            <Icon name="camera" class="text-muted-foreground size-6" />
          </div>
          <div class="text-center">
            <p class="text-foreground text-sm font-medium">
              <span class="text-primary underline-offset-2 hover:underline">{{ props.title }}</span>
              &nbsp;or drag &amp; drop
            </p>
            <p class="text-muted-foreground mt-0.5 text-xs">JPG, PNG, GIF, WEBP · max 5 MB</p>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>
