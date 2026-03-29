<script setup lang="ts">
import { useField, useFieldArray } from "vee-validate";import { computed, onBeforeUnmount, ref, useTemplateRef } from "vue";
import Icon from "@/components/icons/Icon.vue";
import { Separator } from "@/components/ui/separator";
import { BLOCKED_MIMETYPES, BLOCKED_EXTENSIONS, ALLOWED_IMAGE_TYPES } from "@repo/validation";
import FileImageTile from "@/components/files/FileImageTile.vue";
import FileVideoTile from "@/components/files/FileVideoTile.vue";
import FileAudioPlayer from "@/components/files/FileAudioPlayer.vue";
import FilePdfItem from "@/components/files/FilePdfItem.vue";
import FileGenericItem from "@/components/files/FileGenericItem.vue";

type FileCategory = "image" | "video" | "audio" | "pdf" | "other";

interface CategorizedFile {
  file: File;
  category: FileCategory;
  index: number;
}

interface Props {
  name: string;
  validator?: string;
  disabled?: boolean;
  initialValue?: File[];
  maxSize: number;
  max?: number;
  label?: string;
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  initialValue: () => [],
});

const { fields, push, remove } = useFieldArray<File>(props.name);
const { errorMessage } = useField(props.name, props.validator, {
  initialValue: props.initialValue ?? [],
  validateOnMount: true,
});

const fileInputRef = useTemplateRef<HTMLInputElement>("fileInput");
const imageInputRef = useTemplateRef<HTMLInputElement>("imageInput");

const inlineError = ref<string | null>(null);
let inlineErrorTimer: ReturnType<typeof setTimeout> | null = null;
const isDragging = ref(false);

// ─── Object URL management ───────────────────────────────────────────────────
const objectUrls = ref(new Map<File, string>());

function getPreviewUrl(file: File): string {
  if (objectUrls.value.has(file)) return objectUrls.value.get(file)!;
  const url = URL.createObjectURL(file);
  objectUrls.value.set(file, url);
  return url;
}

function revokeUrl(file: File) {
  const url = objectUrls.value.get(file);
  if (url) {
    URL.revokeObjectURL(url);
    objectUrls.value.delete(file);
  }
}

onBeforeUnmount(() => {
  objectUrls.value.forEach((url) => URL.revokeObjectURL(url));
  objectUrls.value.clear();
});

// ─── Computed ────────────────────────────────────────────────────────────────
const files = computed(() => fields.value.map((field) => field.value));
const isFull = computed(() => props.max != null && fields.value.length >= props.max);
const canAddMore = computed(() => !props.disabled && !isFull.value);

const categorizedFiles = computed<CategorizedFile[]>(() =>
  files.value
    .map((file, index) => ({
      file: file as File,
      category: categorize(file as File),
      index,
    }))
    .filter((e) => e.file instanceof File),
);

const mediaTiles = computed(() => categorizedFiles.value.filter((e) => e.category === "image" || e.category === "video"));
const listFiles = computed(() => categorizedFiles.value.filter((e) => e.category !== "image" && e.category !== "video"));

// ─── Categorization ──────────────────────────────────────────────────────────
function categorize(file: File): FileCategory {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type === "application/pdf") return "pdf";
  return "other";
}

// ─── Error display ───────────────────────────────────────────────────────────
function showError(msg: string) {
  inlineError.value = msg;
  if (inlineErrorTimer) clearTimeout(inlineErrorTimer);
  inlineErrorTimer = setTimeout(() => (inlineError.value = null), 4000);
}

// ─── Deduplication key ───────────────────────────────────────────────────────
function fileKey(f: File): string {
  return `${f.name}__${f.size}__${f.lastModified}`;
}

// ─── Core file-add logic ─────────────────────────────────────────────────────
function addFiles(fileList: FileList | null) {
  if (!fileList || props.disabled) return;

  const remaining = props.max != null ? props.max - files.value.length : Infinity;
  if (remaining <= 0) return;

  const existingKeys = new Set(
    files.value.filter((e): e is File => e instanceof File).map(fileKey),
  );

  const maxBytes = props.maxSize;
  const filtered: File[] = [];
  let blockedCount = 0;
  let oversizeCount = 0;
  let duplicateCount = 0;

  for (const f of Array.from(fileList)) {
    // Block dangerous file types
    if (BLOCKED_EXTENSIONS.some((ext) => f.name.toLowerCase().endsWith(ext))) {
      blockedCount++;
      continue;
    }
    if (BLOCKED_MIMETYPES.some((mime) => f.type.startsWith(mime))) {
      blockedCount++;
      continue;
    }

    // Validate image MIME types specifically
    if (f.type.startsWith("image/") && !ALLOWED_IMAGE_TYPES.includes(f.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
      blockedCount++;
      continue;
    }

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

  // Show contextual error messages
  if (blockedCount) showError(`${blockedCount} file(s) not allowed.`);
  else if (oversizeCount) showError(`${oversizeCount} file(s) exceed size limit.`);
  else if (duplicateCount) showError(`${duplicateCount} duplicate(s) skipped.`);

  for (const f of toAdd) {
    push(f);
  }
}

// ─── Remove ──────────────────────────────────────────────────────────────────
function removeFile(index: number) {
  const entry = files.value[index];
  if (entry instanceof File) revokeUrl(entry);
  remove(index);
}

// ─── Pickers ─────────────────────────────────────────────────────────────────
function openFilePicker() {
  if (canAddMore.value) fileInputRef.value?.click();
}
function openImagePicker() {
  if (canAddMore.value) imageInputRef.value?.click();
}

function handleInputChange(e: Event) {
  const input = e.target as HTMLInputElement;
  addFiles(input.files);
  input.value = "";
}

// ─── Drag-and-drop ───────────────────────────────────────────────────────────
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
  if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) {
    isDragging.value = false;
  }
}
</script>

<template>
  <div
    class="flex w-full flex-col gap-2"
    @dragover="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
  >
    <!-- Label -->
    <label v-if="label" class="ml-1 text-sm font-medium">
      {{ label }}
      <span v-if="max" class="text-muted-foreground font-normal">
        ({{ files.length }}/{{ max }})
      </span>
    </label>

    <!-- Hidden inputs -->
    <input
      ref="imageInput"
      type="file"
      multiple
      class="hidden"
      accept="image/*"
      capture="environment"
      :disabled="disabled"
      @change="handleInputChange"
    />
    <input
      ref="fileInput"
      type="file"
      multiple
      class="hidden"
      accept="*/*"
      :disabled="disabled"
      @change="handleInputChange"
    />

    <!-- Input buttons -->
    <div class="bg-input relative flex h-12 items-center overflow-hidden rounded p-0! py-0">
      <button
        type="button"
        :disabled="!canAddMore"
        @click.prevent="openImagePicker()"
        class="hover:bg-popover-hover flex h-full flex-1 cursor-pointer items-center justify-center gap-2 p-2 transition-colors disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Icon name="camera" class="size-5" />
        <span class="text-xs text-muted-foreground">Camera</span>
      </button>
      <Separator orientation="vertical" class="bg-card h-full" />
      <button
        type="button"
        :disabled="!canAddMore"
        @click.prevent="openFilePicker()"
        class="hover:bg-popover-hover flex h-full flex-1 cursor-pointer items-center justify-center gap-2 p-2 transition-colors disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Icon name="paperclip" class="size-5" />
        <span class="text-xs text-muted-foreground">Files</span>
      </button>

      <!-- Drag overlay -->
      <Transition name="fade">
        <div
          v-if="isDragging && canAddMore"
          class="pointer-events-none absolute inset-0 flex items-center justify-center rounded bg-primary/10 ring-2 ring-primary/30"
        >
          <Icon name="download" class="size-5 animate-bounce text-primary" />
          <span class="ml-2 text-sm font-medium text-primary">Drop files here</span>
        </div>
      </Transition>
    </div>

    <!-- ── Media grid (images + videos) ───────────────────────────────────── -->
    <TransitionGroup
      v-if="mediaTiles.length > 0"
      tag="div"
      name="tile"
      class="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5"
    >
      <template v-for="entry in mediaTiles" :key="fileKey(entry.file)">
        <FileImageTile
          v-if="entry.category === 'image'"
          :src="getPreviewUrl(entry.file)"
          :name="entry.file.name"
          :removable="!disabled"
          @remove="removeFile(entry.index)"
        />
        <FileVideoTile
          v-else
          :src="getPreviewUrl(entry.file)"
          :name="entry.file.name"
          :removable="!disabled"
          @remove="removeFile(entry.index)"
        />
      </template>

      <!-- Add more tile -->
      <button
        v-if="canAddMore"
        key="add-more-media"
        type="button"
        aria-label="Add more files"
        class="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border transition-all duration-200 outline-none hover:border-primary/60 hover:bg-muted/50 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
        @click="openFilePicker"
      >
        <div class="flex size-8 items-center justify-center rounded-full bg-muted transition-transform duration-200 hover:scale-110">
          <Icon name="plus" class="size-4 text-muted-foreground" />
        </div>
        <span class="text-[11px] font-medium text-muted-foreground">Add</span>
      </button>
    </TransitionGroup>

    <!-- ── File list (audio, pdf, other) ──────────────────────────────────── -->
    <TransitionGroup
      v-if="listFiles.length > 0"
      tag="div"
      name="slide-up"
      class="flex flex-col gap-1.5"
    >
      <template v-for="entry in listFiles" :key="fileKey(entry.file)">
        <FileAudioPlayer
          v-if="entry.category === 'audio'"
          :src="getPreviewUrl(entry.file)"
          :name="entry.file.name"
          :removable="!disabled"
          @remove="removeFile(entry.index)"
        />
        <FilePdfItem
          v-else-if="entry.category === 'pdf'"
          :src="getPreviewUrl(entry.file)"
          :name="entry.file.name"
          :removable="!disabled"
          @remove="removeFile(entry.index)"
        />
        <FileGenericItem
          v-else
          :src="getPreviewUrl(entry.file)"
          :name="entry.file.name"
          :removable="!disabled"
          @remove="removeFile(entry.index)"
        />
      </template>
    </TransitionGroup>

    <!-- ── Inline error (auto-dismisses) ───────────────────────────────────── -->
    <Transition name="slide-up">
      <p
        v-if="inlineError"
        class="text-destructive bg-destructive/10 ml-1 flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium"
        role="status"
      >
        <Icon name="alert" class="size-3.5 shrink-0" />
        {{ inlineError }}
      </p>
    </Transition>

    <!-- ── Validation error ────────────────────────────────────────────────── -->
    <p v-if="errorMessage" class="text-destructive ml-1 text-sm" role="alert">
      {{ errorMessage }}
    </p>
  </div>
</template>

<style scoped>
/* ── Tile scale-in / scale-out ── */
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

/* ── Fade ── */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ── Slide-up ── */
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.2s ease;
}
.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(4px);
}
</style>