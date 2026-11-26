<script setup lang="ts">
/**
 * SettingsView — the `/settings` overlay route and the shell of its sections.
 *
 * Mobile is a stack of full-screen pages: `/settings` is the index, and each
 * section (`/settings/units`, …) is pushed on top of it with its own back
 * button. Desktop is one dialog: a sidebar of links and the open section beside
 * it, so moving between sections swaps only the content and the dialog stays.
 *
 * A section's forms (change password, redeem a code, …) are routes too: a
 * dialog over their section on desktop, a page of their own on mobile.
 *
 * Both are the same nested routes; only the presentation differs.
 */
import { computed, watchEffect } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import OverlayPage from "@/lib/overlay/OverlayPage.vue";
import Icon from "@/components/icons/Icon.vue";
import { cn } from "@/lib/utils.ts";
import { findSettingsSection, settingsGroups, settingsSections } from "@/features/settings/settingsSections.ts";

const route = useRoute();
const router = useRouter();
const isMobile = useIsMobile();

const activeSection = computed(() => findSettingsSection(route.name));
/** A form route rather than a section or the index. */
const isFormRoute = computed(() => !!activeSection.value && route.name !== activeSection.value.name);

// The bare `/settings` is the mobile index. Desktop has no index page — the
// sidebar is the index — so it opens on the first section instead.
watchEffect(() => {
  if (!isMobile.value && route.name === "Settings") {
    void router.replace({ name: settingsSections[0].name });
  }
});
</script>

<template>
  <!-- On mobile a form is a page of its own: its OverlayPage is the whole screen. -->
  <RouterView v-if="isMobile && isFormRoute" name="form" />

  <!-- Keyed by path so each page mounts afresh and its heading takes focus. -->
  <OverlayPage
    v-else-if="isMobile"
    :key="route.fullPath"
    :title="activeSection?.label ?? 'Settings'"
    :back-to="activeSection ? { name: 'Settings' } : undefined"
  >
    <RouterView v-if="activeSection" />

    <div v-else class="flex flex-col gap-5">
      <AppMenuList v-for="group in settingsGroups" :key="group.id" :label="group.label">
        <AppMenuRow
          v-for="section in group.sections"
          :key="section.name"
          :to="{ name: section.name }"
          :label="section.label"
          :description="section.description"
          :icon="section.icon"
        />
      </AppMenuList>
    </div>
  </OverlayPage>

  <!-- Desktop: a slim title bar over a sidebar of section links and the open section. -->
  <OverlayPage
    v-else
    title="Settings"
    :ui="{
      content: 'w-full max-w-5xl gap-0 overflow-hidden md:h-[min(48rem,85vh)]',
      header: 'min-h-0 px-4 py-2 sm:px-4',
      body: 'flex min-h-0 p-0 sm:p-0',
    }"
  >
    <div class="flex w-48 shrink-0 flex-col border-r border-default lg:w-52">
      <nav aria-label="Settings sections" class="flex flex-col gap-5 px-2 py-3 surface-1 flex-1">
        <div
          v-for="group in settingsGroups"
          :key="group.id"
          role="group"
          :aria-labelledby="`settings-group-${group.id}`"
          class="flex flex-col gap-0.5"
        >
          <AppMonoLabel :id="`settings-group-${group.id}`" class="px-2.5 pb-1.5">{{ group.label }}</AppMonoLabel>
          <RouterLink
            v-for="section in group.sections"
            :key="section.name"
            v-slot="{ href, navigate, isExactActive }"
            :to="{ name: section.name }"
            custom
          >
            <!-- A section stays marked while one of its forms is open over it. -->
            <a
              :href="href"
              :aria-current="isExactActive ? 'page' : activeSection === section ? 'true' : undefined"
              :class="
                cn(
                  'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                  activeSection === section
                    ? 'sidebar-active-item font-medium'
                    : 'text-muted hover:bg-elevated-hover hover:text-default',
                )
              "
              @click="navigate"
            >
              <Icon :name="section.icon" class="size-4 shrink-0" />
              {{ section.label }}
            </a>
          </RouterLink>
        </div>
      </nav>
    </div>

    <div v-if="activeSection" class="scrollArea min-w-0 flex-1 overflow-y-auto p-6">
      <RouterView />
    </div>

    <!-- A form opens as its own dialog over the section it belongs to. -->
    <RouterView name="form" />
  </OverlayPage>
</template>
