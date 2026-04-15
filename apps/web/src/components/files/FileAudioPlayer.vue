<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import Icon from "@/components/icons/Icon.vue";

const props = defineProps<{
  src: string;
  name: string;
  removable?: boolean;
}>();

const emit = defineEmits<{
  remove: [];
}>();

const audio = ref<HTMLAudioElement | null>(null);
const isPlaying = ref(false);
const progress = ref(0);
const duration = ref(0);
let rafId: number | null = null;

function toggle() {
  if (!audio.value) {
    const el = new Audio(props.src);
    audio.value = el;

    el.addEventListener("loadedmetadata", () => {
      duration.value = el.duration;
    });
    el.addEventListener("ended", () => {
      isPlaying.value = false;
      progress.value = 0;
      cancelTick();
    });
  }

  if (isPlaying.value) {
    audio.value.pause();
    isPlaying.value = false;
    cancelTick();
  } else {
    audio.value.play();
    isPlaying.value = true;
    tick();
  }
}

function tick() {
  if (!audio.value) return;
  progress.value = audio.value.currentTime / (audio.value.duration || 1);
  rafId = requestAnimationFrame(tick);
}

function cancelTick() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function seek(e: MouseEvent) {
  if (!audio.value) return;
  const bar = e.currentTarget as HTMLElement;
  const rect = bar.getBoundingClientRect();
  const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  audio.value.currentTime = pct * audio.value.duration;
  progress.value = pct;
}

const timeDisplay = computed(() => {
  const secs = isPlaying.value && audio.value ? audio.value.duration - audio.value.currentTime : duration.value;
  if (!secs || !isFinite(secs)) return "";
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
});

onBeforeUnmount(() => {
  cancelTick();
  if (audio.value) {
    audio.value.pause();
    audio.value = null;
  }
});
</script>

<template>
  <div
    class="group bg-muted/40 flex h-10 items-center gap-2.5 overflow-hidden rounded-lg border px-3 transition-all duration-300"
    :class="isPlaying ? 'ring-primary/20 ring-1' : ''"
  >
    <!-- Play / pause -->
    <button
      type="button"
      class="bg-primary/10 text-primary hover:bg-primary/20 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
      :aria-label="isPlaying ? 'Pause' : 'Play'"
      @click.stop="toggle"
    >
      <Icon :name="isPlaying ? 'pause' : 'play'" class="size-3" :class="!isPlaying && 'ml-0.5'" />
    </button>

    <!-- Progress bar (visible when playing or has been played) -->
    <div
      v-if="isPlaying || progress > 0"
      class="bg-border relative h-1 min-w-0 flex-1 cursor-pointer rounded-full"
      @click.stop="seek"
    >
      <div
        class="bg-primary absolute inset-y-0 left-0 rounded-full transition-[width] duration-75"
        :style="{ width: `${progress * 100}%` }"
      />
      <div
        class="bg-primary absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full shadow-sm transition-[left] duration-75"
        :style="{ left: `calc(${progress * 100}% - 5px)` }"
      />
    </div>

    <!-- Filename (shown when not playing) -->
    <span v-if="!isPlaying && progress === 0" class="text-muted-foreground min-w-0 flex-1 truncate text-xs">
      {{ name }}
    </span>

    <!-- Time -->
    <span v-if="timeDisplay" class="text-muted-foreground shrink-0 text-[11px] tabular-nums">
      {{ timeDisplay }}
    </span>

    <!-- Remove -->
    <button
      v-if="removable"
      type="button"
      class="text-muted-foreground hover:bg-destructive/10 hover:text-destructive ml-auto flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full opacity-0 transition-all group-hover:opacity-100 [@media(hover:none)]:opacity-100"
      aria-label="Remove audio"
      @click.stop="emit('remove')"
    >
      <Icon name="close" class="size-3" />
    </button>
  </div>
</template>
