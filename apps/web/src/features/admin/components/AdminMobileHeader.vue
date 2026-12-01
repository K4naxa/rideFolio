<script setup lang="ts">
/**
 * AdminMobileHeader — the phone header over every admin page: a back arrow
 * and the page title, styled like OverlayPage's so the admin stack reads like
 * settings. These are ordinary pages, though, so the bottom bar stays.
 */
import { nextTick, useTemplateRef, watch } from "vue";
import { type RouteLocationRaw, useRouter } from "vue-router";
import { AppIcons } from "@/assets/AppIcons.ts";

const props = defineProps<{ title: string; backTo: RouteLocationRaw; backLabel: string }>();

const router = useRouter();

/*
  Back steps through history when the previous entry is where it leads, as it
  is after tapping in from the panel, so that page keeps its state. A deep link
  has nothing behind it, so it replaces instead.
*/
function goBack() {
  const target = router.resolve(props.backTo).fullPath;
  if (window.history.state?.back === target) router.back();
  else void router.replace(target);
}

// A route change does not move focus; starting at the heading tells
// screen-reader users which page they are on.
const heading = useTemplateRef("heading");
watch(
  () => props.title,
  () => nextTick(() => heading.value?.focus({ preventScroll: true })),
);
</script>

<template>
  <header class="surface-0 sticky top-(--sticky-top) z-20 flex items-center gap-2.5 border-b border-default px-3 py-2">
    <UButton variant="ghost" color="neutral" :icon="AppIcons.arrowLeft" :aria-label="backLabel" @click="goBack" />
    <h1 ref="heading" tabindex="-1" class="min-w-0 flex-1 truncate text-xl font-semibold focus:outline-none">
      {{ title }}
    </h1>
    <!-- A page's own actions, teleported in (the ⋯ menu on a user's details). -->
    <div id="admin-header-actions" class="flex shrink-0 items-center empty:hidden" />

    <!-- Rounds the top of the page under the header, so it reads as a sheet. -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-0 top-full h-(--radius-xl) rounded-t-xl border border-b-0 border-default shadow-[0_0_0_100vmax_var(--ui-bg)] [clip-path:inset(0)]"
    />
  </header>
</template>
