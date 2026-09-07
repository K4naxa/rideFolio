<script setup lang="ts">
import type { ImageAsset } from "@repo/validation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils.ts";
import type { HTMLAttributes } from "vue";

const props = defineProps<{
  name?: string;
  image?: ImageAsset | null;

  class?: HTMLAttributes["class"];
  classFallback?: HTMLAttributes["class"];
}>();
</script>

<template>
  <Avatar class="text-sidebar size-10 rounded-lg" :class="props.class">
    <AvatarImage :src="props.image?.thumbnail.url || ''" :alt="name || 'User Avatar'" />
    <AvatarFallback
      class="bg-primary/20 text-primary rounded-lg text-xs"
      :class="props.classFallback"
    >
      {{ getInitials(props.name).toUpperCase() }}
    </AvatarFallback>
  </Avatar>
</template>

<style scoped></style>
