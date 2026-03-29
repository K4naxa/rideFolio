<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";

defineProps<{
  src: string;
  name: string;
  removable?: boolean;
}>();

const emit = defineEmits<{
  remove: [];
}>();

function openPdf(url: string) {
  window.open(url, "_blank", "noopener");
}
</script>

<template>
  <div class="group flex h-10 items-center gap-2.5 rounded-lg border bg-muted/40 px-3">
    <button
      type="button"
      class="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5"
      @click="openPdf(src)"
    >
      <div class="flex size-6 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <Icon name="fileText" class="size-3" />
      </div>
      <span class="min-w-0 flex-1 truncate text-left text-xs text-muted-foreground">{{ name }}</span>
    </button>

    <button
      v-if="removable"
      type="button"
      class="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground opacity-0 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 [@media(hover:none)]:opacity-100"
      aria-label="Remove PDF"
      @click.stop="emit('remove')"
    >
      <Icon name="close" class="size-3" />
    </button>
  </div>
</template>