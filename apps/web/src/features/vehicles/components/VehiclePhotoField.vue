<!-- VehiclePhotoField.vue -->
<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { useDropZone, useObjectUrl } from "@vueuse/core";
import type { DropdownMenuItem } from "@nuxt/ui";
import { ALLOWED_IMAGE_TYPES, imageSchema, MAX_IMAGE_SIZE, type ImageAsset } from "@repo/validation";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import ResponsiveDropdown from "@/components/forms/ResponsiveDropdown.vue";
import { AppIcons } from "@/assets/AppIcons.ts";
import { cn } from "@/lib/utils.ts";

const props = defineProps<{
  /** The photo the vehicle has now. Absent when creating. */
  current?: ImageAsset | null;
  /** Vehicle type code, for the glyph shown while the photo loads. */
  type?: string;
}>();

/** A newly picked file. It is uploaded on save and replaces `current`. */
const file = defineModel<File | undefined>();

/*
  Remove only marks the current photo. The form applies it on save, like every
  other change, so closing the form still leaves the photo in place — unlike the
  account avatar, which deletes on the spot because it lives outside a form.
*/
const removed = defineModel<boolean>("removed", { default: false });

const previewUrl = useObjectUrl(file);
const showsCurrent = computed(() => !file.value && !!props.current && !removed.value);
const hasPhoto = computed(() => !!file.value || showsCurrent.value);

const error = ref<string | null>(null);
const input = useTemplateRef("input");

function accept(files: File[] | FileList | null) {
  const picked = files?.[0];
  if (!picked) return;

  const result = imageSchema.safeParse(picked);
  if (!result.success) {
    error.value = result.error.issues[0]?.message ?? "This file can't be used as a photo";
    return;
  }

  error.value = null;
  file.value = picked;
  removed.value = false;
}

function browse() {
  input.value?.click();
}

function onInputChange(event: Event) {
  const el = event.target as HTMLInputElement;
  accept(el.files);
  // Cleared so picking the same file again still fires `change`.
  el.value = "";
}

function remove() {
  file.value = undefined;
  // A picked-but-unsaved file simply goes away; only a saved photo needs removing on the server.
  removed.value = !!props.current;
  error.value = null;
}

const dropZone = useTemplateRef("dropZone");
const { isOverDropZone } = useDropZone(dropZone, { onDrop: accept });

const menuItems = computed<DropdownMenuItem[]>(() => [
  { label: "Change photo", icon: AppIcons.camera, onSelect: browse },
  { label: "Remove photo", icon: AppIcons.trash, color: "error", onSelect: remove },
]);

const maxSizeLabel = `${Math.round(MAX_IMAGE_SIZE / 1024 / 1024)} MB`;
</script>

<template>
  <div class="flex flex-col gap-2">
    <!-- The photo is shown the way the vehicle page crops its cover, and the whole
         image is the menu trigger. The "Edit photo" label is what makes it read as
         a control; it is also the button's accessible name. -->
    <ResponsiveDropdown v-if="hasPhoto" :items="menuItems" title="Photo" align="end">
      <button
        type="button"
        aria-label="Edit photo"
        data-testid="vehicle-photo"
        class="focus-visible:outline-primary relative block aspect-video w-full overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 sm:aspect-3/1"
      >
        <VehicleAvatar
          :image="file ? undefined : current"
          :src="previewUrl"
          :type="type"
          :alt="file?.name ?? current?.originalName ?? 'Vehicle photo'"
          class="rounded-none"
        />
        <span
          aria-hidden="true"
          class="bg-default/70 text-highlighted absolute right-2 bottom-2 inline-flex items-center gap-1.5 rounded-md border border-white/25 px-2 py-1 text-xs font-medium backdrop-blur-md"
        >
          <UIcon :name="AppIcons.camera" class="size-3.5" />
          Edit photo
        </span>
      </button>
    </ResponsiveDropdown>

    <button
      v-else
      ref="dropZone"
      type="button"
      :class="
        cn(
          'border-accented bg-default text-muted hover:text-default flex h-28 w-full flex-col items-center justify-center gap-1 rounded-lg border-[1.5px] border-dashed text-sm transition-colors sm:h-32',
          'hover:border-primary/60 focus-visible:outline-primary focus-visible:outline-2 focus-visible:outline-offset-2',
          isOverDropZone && 'border-primary bg-primary/5',
        )
      "
      @click="browse"
    >
      <UIcon :name="AppIcons.camera" class="text-dimmed mb-0.5 size-5" />
      <span class="text-default font-medium">Add a photo</span>
      <span class="text-dimmed text-xs">JPG, PNG or WEBP, up to {{ maxSizeLabel }}</span>
    </button>

    <p v-if="removed && current" class="text-muted flex items-center gap-2 text-xs">
      Photo will be removed when you save.
      <UButton variant="link" size="xs" class="p-0" label="Undo" @click="removed = false" />
    </p>
    <p v-if="error" role="alert" class="text-error text-xs">{{ error }}</p>

    <input
      ref="input"
      type="file"
      :accept="ALLOWED_IMAGE_TYPES.join(',')"
      class="hidden"
      data-testid="vehicle-photo-input"
      @change="onInputChange"
    />
  </div>
</template>
