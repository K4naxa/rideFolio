<script setup lang="ts">
/**
 * VehicleNav — the tab row under the vehicle hero.
 *
 * The canvases draw this twice, and they are genuinely different controls
 * rather than one control at two sizes:
 *
 *  - Desktop (`VehicleView.dc.html`, canvas 2a): underline tabs. A quiet row
 *    with a hairline under it and a 2px bone rule under the active tab.
 *  - Mobile (the PWA frames): a horizontally scrolling row of pills. The
 *    active pill is filled bone, the rest are elevated with a hairline border.
 *
 * Both are driven by one `TABS` array, so a route only has to be added once.
 * The list is intentionally short for now — statistics, files and reminders
 * arrive with the views that back them.
 */
import { computed } from "vue";
import type { NavigationMenuItem } from "@nuxt/ui";

import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";

const { currentVehicleId } = useCurrentVehicle();

const TABS = computed<NavigationMenuItem[]>(() => {
  const base = `/vehicles/${currentVehicleId.value}`;
  return [
    { label: "Overview", to: base, exact: true },
    { label: "To-dos", to: `${base}/todos` },
    { label: "Notes", to: `${base}/notes` },
    { label: "Shopping list", to: `${base}/shopping-list` },
  ];
});
</script>

<template>
  <!--
    Desktop — underline tabs. `variant="link"` drops the pill background that
    Nuxt UI uses by default, and `highlight` supplies the active rule. The theme
    parks that rule 8px below the link (`after:-bottom-2`) and draws it 1px; the
    canvas wants it sitting on the row's own hairline at 2px, which is what the
    `after:` overrides below do.
  -->
  <UDashboardToolbar class="-mx-4 sm:-mx-6 hidden md:block">
    <UNavigationMenu
      :items="TABS"
      color="neutral"
      orientation="horizontal"
      variant="link"
      highlight
      highlight-color="primary"
      class=""
      :ui="{
        list: 'gap-1.5',
        link: 'after:inset-x-0  after:h-0.5',
      }"
    />
  </UDashboardToolbar>

  <!--
    Mobile — scrolling pills. `activeVariant` / `activeColor` let one UButton
    express both states, so there is no manual route matching here. Unlike the
    hero these sit on the page surface, not on a photo, so they use the theme
    colours and follow light/dark correctly.
  -->
  <ScrollableNav
    aria-label="Vehicle sections"
    class="scrollbar-none flex gap-2 overflow-x-auto pt-4 md:hidden"
  >
    <UButton
      v-for="tab in TABS"
      :key="tab.to as string"
      :to="tab.to"
      :exact="tab.exact"
      :label="tab.label"
      color="neutral"
      variant="subtle"
      active-color="primary"
      active-variant="solid"
      size="sm"
      class="shrink-0 rounded-full px-3.5 py-2 text-xs"
    />
  </ScrollableNav>
</template>
