<script setup lang="ts">
/**
 * AdminLayout — the chrome around every admin page.
 *
 * Desktop: one sticky bar with the area's name and a tab per section.
 * Phones: a back header, like settings — the panel (`/admin`) goes back home,
 * a section goes back to the panel. Each section page renders its own title on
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

const activeSection = computed(() => adminSections.find((section) => section.name === route.name));

const tabs = computed<NavigationMenuItem[]>(() =>
  adminSections.map((section) => ({ label: section.label, to: { name: section.name } })),
);
</script>

<template>
  <div class="flex min-w-0 flex-1 flex-col">
    <AdminMobileHeader
      v-if="isMobile"
      :title="activeSection?.label ?? 'Admin panel'"
      :back-to="activeSection ? { name: 'Admin' } : { name: 'Dashboard' }"
      :back-label="activeSection ? 'Back to admin panel' : 'Back to home'"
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

    <UContainer class="flex flex-1 flex-col py-4 lg:py-6">
      <RouterView />
    </UContainer>
  </div>
</template>
