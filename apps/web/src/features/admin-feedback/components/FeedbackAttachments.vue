<script setup lang="ts">
/** A report's files: images and videos as a tile grid, everything else as file rows. */
import { computed } from "vue";
import type { FileAsset, ImageAsset, MediaAsset } from "@repo/validation";
import ImageLightbox from "@/modals/ImageLightbox.vue";
import Image from "@/components/files/images/Image.vue";
import FileVideoTile from "@/components/files/FileVideoTile.vue";
import FileAudioPlayer from "@/components/files/FileAudioPlayer.vue";
import FilePdfItem from "@/components/files/FilePdfItem.vue";
import FileGenericItem from "@/components/files/FileGenericItem.vue";

const props = defineProps<{ files: MediaAsset[] }>();

const images = computed(() => props.files.filter((f): f is ImageAsset => f.assetType === "IMAGE"));
const fileOf = (type: FileAsset["assetType"]) => props.files.filter((f): f is FileAsset => f.assetType === type);
</script>

<template>
  <div class="flex flex-col gap-2">
    <div v-if="images.length || fileOf('VIDEO').length" class="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
      <ImageLightbox
        v-for="(image, i) in images"
        :key="i"
        :image="image"
        :alt="image.originalName"
        class="group relative aspect-4/3 overflow-hidden rounded-lg border border-default bg-muted"
      >
        <Image
          :image="image"
          :alt="image.originalName"
          sizes="(min-width: 1280px) 20vw, 45vw"
          class="size-full cursor-zoom-in object-cover"
        />
      </ImageLightbox>
      <FileVideoTile v-for="(f, i) in fileOf('VIDEO')" :key="i" :src="f.url" :name="f.originalName" />
    </div>

    <FileAudioPlayer v-for="(f, i) in fileOf('AUDIO')" :key="i" :src="f.url" :name="f.originalName" />
    <FilePdfItem v-for="(f, i) in fileOf('PDF')" :key="i" :src="f.url" :name="f.originalName" />
    <FileGenericItem v-for="(f, i) in fileOf('OTHER')" :key="i" :src="f.url" :name="f.originalName" />
  </div>
</template>
