<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import Button from "@/components/ui/button/Button.vue";
import VideoLightbox from "@/modals/VideoLightbox.vue";

defineProps<{
  src: string;
  name: string;
  removable?: boolean;
}>();

const emit = defineEmits<{
  remove: [];
}>();
</script>

<template>
  <VideoLightbox
    :src="src"
    :alt="name"
    class="group bg-muted relative aspect-square overflow-hidden rounded-xl border"
  >
    <!-- Video thumbnail via native element -->
    <video
      :src="src"
      preload="metadata"
      class="size-full object-cover"
      @loadeddata="($event.target as HTMLVideoElement).currentTime = 0.5"
    />

    <!-- Play overlay -->
    <div
      class="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/20 transition-colors hover:bg-black/30"
    >
      <div
        class="flex size-10 items-center justify-center rounded-full bg-black/20 shadow-lg backdrop-blur-sm"
      >
        <Icon name="play" class="text-default ml-0.5 size-4" />
      </div>
    </div>

    <!-- Remove button -->
    <Button
      v-if="removable"
      variant="destructive"
      size="icon-sm"
      type="button"
      aria-label="Remove video"
      class="absolute top-1.5 right-1.5 size-6 rounded-full opacity-0 shadow-md transition-all duration-150 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
      @click.stop="emit('remove')"
    >
      <Icon name="close" class="size-3" />
    </Button>
  </VideoLightbox>
</template>
