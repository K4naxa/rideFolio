<script setup lang="ts">
/**
 * AdminLayout — the chrome around every admin page.
 *
 * Desktop: one sticky bar with the area's name and a tab per section.
 * Phones: a back header, like settings — the panel (`/admin`) goes back home,
 * a section goes back to the panel, and a page inside a section (a user's
 * details) goes back to the section. Each section page renders its own title on
 * desktop only, since the phone header already carries it.
 */
import { computed } from "vue";
import { useRoute } from "vue-router";
import type { NavigationMenuItem } from "@nuxt/ui";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { adminSections } from "@/features/admin/adminSections.ts";
import AdminMobileHeader from "@/features/admin/components/AdminMobileHeader.vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const route = useRoute();
const isMobile = useIsMobile();

// Matched through the parents too, so a section's child page still finds its section.
const activeSection = computed(() =>
  adminSections.find((section) => route.matched.some((record) => record.name === section.name)),
);

const mobileHeader = computed(() => {
  const section = activeSection.value;
  if (!section) return { title: "Admin panel", backTo: { name: "Dashboard" }, backLabel: "Back to home" };
  if (route.name !== section.name) {
    return {
      title: route.meta.title ?? section.label,
      backTo: { name: section.name },
      backLabel: `Back to ${section.label.toLowerCase()}`,
    };
  }
  return { title: section.label, backTo: { name: "Admin" }, backLabel: "Back to admin panel" };
});

const tabs = computed<NavigationMenuItem[]>(() =>
  adminSections.map((section) => ({ label: section.label, to: { name: section.name } })),
);
</script>

<template>
  <!-- Phones: a full-bleed section fills the screen, so its own bottom bars sit at the bottom. -->
  <div class="flex min-w-0 flex-1 flex-col" :class="isMobile && route.meta.fullBleed && 'min-h-app'">
    <AdminMobileHeader
      v-if="isMobile"
      :title="mobileHeader.title"
      :back-to="mobileHeader.backTo"
      :back-label="mobileHeader.backLabel"
    />

    <div v-else class="surface-1 sticky top-0 z-20 border-b border-default">
      <UContainer class="flex h-14 items-stretch gap-4">
        <div class="flex items-center gap-3">
          <span class="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
            <UIcon :name="AppIcons.shield" class="size-4.5" />
          </span>
          <span class="text-lg font-semibold">Admin</span>
        </div>
        <USeparator orientation="vertical" class="h-6 self-center" />
        <UNavigationMenu
          :items="tabs"
          aria-label="Admin sections"
          color="neutral"
          orientation="horizontal"
          variant="link"
          highlight
          highlight-color="primary"
          :ui="{
            list: 'h-full gap-1.5',
            link: 'h-full  after:inset-x-0 after:-bottom-px after:h-0.5',
          }"
        />
      </UContainer>
    </div>

    <!--
      Full bleed. Desktop sizes it from the space left under the admin bar (a 0px basis that
      grows, min-h-0), not from its content, so it ends at the bottom of the canvas and its panes
      scroll on their own.
    -->
    <div v-if="route.meta.fullBleed" class="flex flex-col" :class="isMobile ? 'flex-1' : 'min-h-0 grow basis-0'">
      <RouterView />
    </div>
    <UContainer v-else class="flex flex-1 flex-col py-4 lg:py-6">
      <RouterView />
    </UContainer>
  </div>
</template>
