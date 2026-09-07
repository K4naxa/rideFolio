<script setup lang="ts">
import { ref } from "vue";
import Icon from "@/components/icons/Icon.vue";
import Button from "@/components/ui/button/Button.vue";
import ImageLightbox from "@/modals/ImageLightbox.vue";

defineProps<{
  src: string;
  name: string;
  removable?: boolean;
}>();

const emit = defineEmits<{
  remove: [];
}>();

const hasError = ref(false);
</script>

<template>
  <component
    :is="hasError ? 'div' : ImageLightbox"
    :src="src"
    :blurhash="null"
    :alt="name"
    :width="null"
    :height="null"
    class="group bg-muted relative aspect-square overflow-hidden rounded-xl border"
  >
    <!-- Error state -->
    <div
      v-if="hasError"
      class="text-muted flex size-full flex-col items-center justify-center gap-1"
    >
      <Icon name="alert" class="size-4" />
      <span class="text-[10px]">Failed</span>
    </div>

    <!-- Image -->
    <img
      v-else
      :src="src"
      :alt="name"
      class="size-full cursor-zoom-in object-cover transition-transform duration-300 group-hover:scale-105"
      @error="hasError = true"
    />

    <Button
      v-if="removable"
      variant="destructive"
      size="icon-sm"
      type="button"
      aria-label="Remove image"
      class="absolute top-1.5 right-1.5 size-6 rounded-full opacity-0 shadow-md transition-all duration-150 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
      @click.stop="emit('remove')"
    >
      <Icon name="close" class="size-3" />
    </Button>
  </component>
</template>
