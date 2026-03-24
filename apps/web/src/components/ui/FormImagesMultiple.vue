<script lang="ts" setup>
import { computed, type InputHTMLAttributes, onBeforeUnmount, ref, watch } from "vue";
import Button from "./button/Button.vue";
import Icon from "../icons/Icon.vue";
import Label from "./label/Label.vue";
import { useField, useFieldArray } from "vee-validate";
import ImageLightbox from "@/modals/ImageLightbox.vue";

type ImageEntry = File | string;

interface Props {
  name: string;
  validator?: string;
  initialValue?: string[] | null;

  label?: string;
  max?: number;
  disabled?: boolean;
  variant?: "default" | "compact";
  /** Max file size in MB (default: 10) */
  maxSizeMb?: number;
  /** Extra accepted MIME types beyond image/* */
  accept?: InputHTMLAttributes["accept"];
}

const props = withDefaults(defineProps<Props>(), {
  max: 5,
  disabled: false,
  variant: "default",
  label: undefined,
  errorMessage: null,
  maxSizeMb: 10,
  accept: "image/*",
});

const { fields, push, remove } = useFieldArray<File>(props.name);
const { errorMessage } = useField(props.name, props.validator, {
  initialValue: props.initialValue ?? [],
  validateOnMount: true,
});

// ─── State ────────────────────────────────────────────────────────────────────
const isDragging = ref(false);
const inputRef = ref<HTMLInputElement | null>(null);
const lightboxSrc = ref<string | null>(null);
const inlineError = ref<string | null>(null);
let inlineErrorTimer: ReturnType<typeof setTimeout> | null = null;

const images = computed(() => fields.value.map((f) => f.value));
const isFull = computed(() => fields.value.length >= props.max);
const canAddMore = computed(() => !props.disabled && !isFull.value);

const objectUrls = ref(new Map<ImageEntry, string>());

function getPreviewUrl(entry: ImageEntry): string {
  if (typeof entry === "string") return entry;
  if (objectUrls.value.has(entry)) return objectUrls.value.get(entry)!;
  const url = URL.createObjectURL(entry);
  objectUrls.value.set(entry, url);
  return url;
}

function isNewFile(entry: ImageEntry): boolean {
  return entry instanceof File;
}

onBeforeUnmount(() => {
  objectUrls.value.forEach((url) => URL.revokeObjectURL(url));
  objectUrls.value.clear();
});

// ─── Deduplication key ────────────────────────────────────────────────────────
function fileKey(f: File): string {
  return `${f.name}__${f.size}__${f.lastModified}`;
}

// ─── Inline error helper ──────────────────────────────────────────────────────
function showError(msg: string) {
  inlineError.value = msg;
  if (inlineErrorTimer) clearTimeout(inlineErrorTimer);
  inlineErrorTimer = setTimeout(() => (inlineError.value = null), 4000);
}

// ─── Core file-add logic ──────────────────────────────────────────────────────
function addFiles(fileList: FileList | null) {
  if (!fileList || props.disabled) return;

  const remaining = props.max - images.value.length;
  if (remaining <= 0) return;

  const existingKeys = new Set(images.value.filter((e): e is File => e instanceof File).map(fileKey));

  const maxBytes = props.maxSizeMb * 1024 * 1024;
  const filtered: File[] = [];
  let duplicateCount = 0;
  let oversizeCount = 0;

  for (const f of Array.from(fileList)) {
    if (!f.type.startsWith("image/")) continue;
    if (f.size > maxBytes) {
      oversizeCount++;
      continue;
    }
    if (existingKeys.has(fileKey(f))) {
      duplicateCount++;
      continue;
    }
    filtered.push(f);
  }

  const toAdd = filtered.slice(0, remaining);

  if (oversizeCount) showError(`${oversizeCount} file(s) exceed ${props.maxSizeMb} MB limit.`);
  if (duplicateCount) showError(`${duplicateCount} duplicate(s) skipped.`);

  if (toAdd.length > 0) {
    for (const f of toAdd) {
      push(f);
    }
  }
}

function removeImage(index: number) {
  const entry = images.value[index];
  if (entry instanceof File && objectUrls.value.has(entry)) {
    URL.revokeObjectURL(objectUrls.value.get(entry)!);
    objectUrls.value.delete(entry);
  }

  remove(index);
}

// ─── Drag-and-drop ────────────────────────────────────────────────────────────
function handleDrop(e: DragEvent) {
  e.preventDefault();
  isDragging.value = false;
  if (!canAddMore.value) return;
  addFiles(e.dataTransfer?.files ?? null);
}

function handleDragOver(e: DragEvent) {
  e.preventDefault();
  if (!props.disabled) isDragging.value = true;
}

function handleDragLeave(e: DragEvent) {
  // Only reset if leaving the component root (not a child)
  if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) {
    isDragging.value = false;
  }
}

function handleInputChange(e: Event) {
  const input = e.target as HTMLInputElement;
  addFiles(input.files);
  input.value = "";
}

function openFilePicker() {
  if (canAddMore.value) inputRef.value?.click();
}
</script>

<template>
  <div
    :aria-invalid="!!errorMessage"
    class="flex w-full flex-col gap-2"
    @dragover="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
  >
    <!-- Label -->
    <Label v-if="label" class="ml-1 font-medium">
      {{ label }}
      <span class="text-muted-foreground font-normal"> ({{ images.length }}/{{ max }}) </span>
    </Label>

    <!-- Hidden file input -->
    <input
      ref="inputRef"
      type="file"
      :accept="accept"
      multiple
      class="hidden"
      :disabled="disabled"
      @change="handleInputChange"
    />

    <!-- ── Empty Drop Zone ──────────────────────────────────────────────── -->
    <div
      v-if="images.length === 0"
      role="button"
      tabindex="0"
      :class="[
        'relative flex rounded-xl border-2 border-dashed',
        'transition-all duration-200 outline-none select-none',
        variant === 'compact'
          ? 'items-center gap-3 px-4 py-3'
          : 'flex-col items-center justify-center gap-3 px-6 py-10',
        isDragging ? 'border-primary bg-primary/8 scale-[1.01]' : 'border-border',
        canAddMore
          ? 'hover:border-primary/60 hover:bg-muted/40 focus-visible:border-primary focus-visible:ring-primary/30 cursor-pointer focus-visible:ring-2'
          : 'cursor-not-allowed opacity-50',
      ]"
      @click="openFilePicker"
      @keydown.enter.prevent="openFilePicker"
      @keydown.space.prevent="openFilePicker"
    >
      <!-- Drag-active overlay label -->
      <Transition name="fade">
        <div
          v-if="isDragging"
          class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center rounded-xl"
        >
          <Icon name="download" :class="['text-primary animate-bounce', variant === 'compact' ? 'size-6' : 'size-10']" />
          <p class="text-primary mt-2 text-sm font-semibold">Drop images here</p>
        </div>
      </Transition>

      <!-- Compact: horizontal layout -->
      <div
        v-if="variant === 'compact'"
        :class="['flex items-center gap-3 transition-opacity', isDragging ? 'opacity-0' : 'opacity-100']"
      >
        <div class="bg-muted flex size-9 shrink-0 items-center justify-center rounded-full">
          <Icon name="camera" class="text-muted-foreground size-4" />
        </div>
        <div class="text-left">
          <p class="text-foreground text-sm font-medium">
            <span class="text-primary underline-offset-2 hover:underline">Browse files</span>
            &nbsp;or drag &amp; drop
          </p>
          <p class="text-muted-foreground text-xs">
            JPG, PNG, GIF, WEBP
            <template v-if="max"> · up to {{ max }}</template>
            <template v-if="maxSizeMb"> · max {{ maxSizeMb }} MB</template>
          </p>
        </div>
      </div>

      <!-- Default: vertical layout -->
      <div
        v-else
        :class="['flex flex-col items-center gap-2 transition-opacity', isDragging ? 'opacity-0' : 'opacity-100']"
      >
        <div class="bg-muted flex size-12 items-center justify-center rounded-full">
          <Icon name="camera" class="text-muted-foreground size-6" />
        </div>
        <div class="text-center">
          <p class="text-foreground text-sm font-medium">
            <span class="text-primary underline-offset-2 hover:underline">Browse files</span>
            &nbsp;or drag &amp; drop
          </p>
          <p class="text-muted-foreground mt-0.5 text-xs">
            JPG, PNG, GIF, WEBP
            <template v-if="max"> · up to {{ max }} images</template>
            <template v-if="maxSizeMb"> · max {{ maxSizeMb }} MB each</template>
          </p>
        </div>
      </div>
    </div>

    <!-- ── Populated Image Grid ───────────────────────────────────────────── -->
    <div v-if="images.length > 0" class="relative">
      <!-- Global drag overlay (sits above the grid) -->
      <Transition name="fade">
        <div
          v-if="isDragging && canAddMore"
          class="border-primary bg-primary/8 pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center rounded-xl border-2 border-dashed"
        >
          <Icon name="download" class="text-primary size-10 animate-bounce" />
          <p class="text-primary mt-2 text-sm font-semibold">Drop to add images</p>
        </div>
      </Transition>

      <TransitionGroup
        tag="div"
        name="tile"
        :class="[
          'grid gap-2',
          variant === 'compact'
            ? 'grid-cols-4 sm:grid-cols-5 md:grid-cols-6'
            : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5',
        ]"
      >
        <!-- Image tiles -->
        <ImageLightbox
          v-for="(entry, index) in images"
          :key="typeof entry === 'string' ? entry : fileKey(entry as File)"
          :url="getPreviewUrl(entry)"
          :class="[
            'group bg-muted relative aspect-square overflow-hidden border',
            variant === 'compact' ? 'rounded-lg' : 'rounded-xl',
          ]"
        >
          <!-- Preview image -->
          <img
            :src="getPreviewUrl(entry)"
            :alt="`Image ${index + 1}`"
            class="size-full cursor-zoom-in object-cover transition-transform duration-300 group-hover:scale-105"
          />

          <!-- Delete button — always visible on touch devices, hover on pointer -->
          <Button
            v-if="!disabled"
            variant="destructive"
            size="icon-sm"
            type="button"
            aria-label="Remove image"
            class="absolute top-1.5 right-1.5 size-6 rounded-full opacity-0 shadow-md transition-all duration-150 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
            @click.stop="removeImage(index)"
          >
            <Icon name="close" class="size-3" />
          </Button>
        </ImageLightbox>

        <!-- Add-more tile -->
        <button
          v-if="canAddMore"
          key="add-more"
          type="button"
          aria-label="Add more images"
          :class="[
            'border-border hover:border-primary/60 hover:bg-muted/50 focus-visible:border-primary focus-visible:ring-primary/30 flex aspect-square flex-col items-center justify-center gap-1.5 border-2 border-dashed transition-all duration-200 outline-none focus-visible:ring-2',
            variant === 'compact' ? 'rounded-lg' : 'rounded-xl',
          ]"
          @click="openFilePicker"
        >
          <div
            :class="[
              'bg-muted flex items-center justify-center rounded-full transition-transform duration-200 hover:scale-110',
              variant === 'compact' ? 'size-6' : 'size-8',
            ]"
          >
            <Icon name="plus" :class="['text-muted-foreground', variant === 'compact' ? 'size-3' : 'size-4']" />
          </div>
          <span v-if="variant !== 'compact'" class="text-muted-foreground text-[11px] font-medium">Add</span>
        </button>
      </TransitionGroup>

      <!-- Drag hint -->
      <div
        v-if="canAddMore && !isDragging && variant !== 'compact'"
        class="mt-2 rounded-lg border border-dashed border-transparent py-1 text-center"
      >
        <p class="text-muted-foreground/60 text-xs">Drag more images anywhere above</p>
      </div>
    </div>

    <!-- ── Inline validation error (auto-dismisses) ───────────────────────── -->
    <Transition name="slide-up">
      <p
        v-if="inlineError"
        class="text-destructive bg-destructive/10 mt-1 ml-1 flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium"
        role="status"
      >
        <Icon name="alert" class="size-3.5 shrink-0" />
        {{ inlineError }}
      </p>
    </Transition>

    <!-- ── Prop-level error message ───────────────────────────────────────── -->
    <p v-if="errorMessage" class="text-destructive ml-1 text-sm" role="alert">
      {{ errorMessage }}
    </p>
  </div>
</template>

<style scoped>
/* ── TransitionGroup: tile scale-in / scale-out ── */
.tile-enter-active {
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.tile-leave-active {
  transition: all 0.2s ease-in;
  position: absolute;
}
.tile-enter-from {
  opacity: 0;
  transform: scale(0.7);
}
.tile-leave-to {
  opacity: 0;
  transform: scale(0.7);
}
.tile-move {
  transition: transform 0.25s ease;
}

/* ── Fade (drag overlay, lightbox backdrop) ── */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ── Slide-up (inline error) ── */
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.2s ease;
}
.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(4px);
}

/* ── Lightbox ── */
.lightbox-enter-active,
.lightbox-leave-active {
  transition: all 0.25s ease;
}
.lightbox-enter-from,
.lightbox-leave-to {
  opacity: 0;
}
.lightbox-enter-from img,
.lightbox-leave-to img {
  transform: scale(0.9);
}
.lightbox-enter-active img,
.lightbox-leave-active img {
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}
</style>
