<script setup lang="ts">
/**
 * AppToolbar — the one control row above a list: search, filters, sort and the
 * page's primary action. Timeline, to-dos, notes and the vehicle tabs use it;
 * Files and Statistics should too, so the row is learned once.
 *
 * THE RULE
 *  - Order, left to right: search · filters · sort · Reset ··· primary action.
 *    Search leads because it is the most used; the primary action is pinned to
 *    the right edge so it sits in the same place on every page.
 *  - Every filter and the sort is an `AppToolbarFilter` in `#filters`, declared
 *    once. On desktop each is a button opening a popover; on phones the row
 *    shows one Filters button and renders the same slot as sections of a bottom
 *    sheet. A page never writes a desktop and a mobile version of a filter.
 *  - Quick toggles worth seeing at a glance (to-do due status, pinned notes) go
 *    in `#chips` as `AppFilterChip`s — a second row that stays on screen at
 *    every width and scrolls sideways on phones.
 *  - Nothing moves when state changes. Reset fades in after the last filter,
 *    into space that was already empty; filter buttons have fixed widths; in the
 *    sheet Reset is disabled, never removed.
 *  - One height: every control is `lg` (40px), so the row reads as one bar.
 *  - The primary action is "New <thing>" with a plus. On phones only the icon
 *    shows and the label stays the accessible name. Pages with nothing to create
 *    (Timeline, Statistics) omit `action`; pages with nothing to search omit
 *    `searchLabel`.
 *  - Reset returns the whole view to its default, search included, and is
 *    offered whenever anything differs from it. The page clears its own filters
 *    on `reset`; the toolbar clears the search.
 *
 * Sticky positioning is the page's call (the timeline pins it, short lists do
 * not), so the toolbar carries no offset of its own.
 */
import { computed, ref } from "vue";
import type { RouteLocationRaw } from "vue-router";
import { AppIcons } from "@/assets/AppIcons.ts";
import AppToolbarSurface from "./AppToolbarSurface.vue";

const props = withDefaults(
  defineProps<{
    /** Accessible name of the search box. Omit it for a page with nothing to search. */
    searchLabel?: string;
    searchPlaceholder?: string;
    /** Filters set, plus a non-default sort — search excluded, it has its own box. */
    activeCount?: number;
    /** What the sheet's confirm button promises: "Show 12 notes". */
    resultCount?: number;
    resultNoun?: { one: string; other: string };
    action?: { label: string; to?: RouteLocationRaw; onClick?: () => void };
  }>(),
  { activeCount: 0, searchPlaceholder: "Search", resultCount: undefined, resultNoun: undefined, action: undefined },
);

const search = defineModel<string>("search", { default: "" });
const emit = defineEmits<{ reset: [] }>();

const sheetOpen = ref(false);

const canReset = computed(() => props.activeCount > 0 || !!search.value);

function reset() {
  search.value = "";
  emit("reset");
}

const showLabel = computed(() => {
  const count = props.resultCount;
  if (count === undefined || !props.resultNoun) return "Show results";
  return `Show ${count} ${count === 1 ? props.resultNoun.one : props.resultNoun.other}`;
});

const sheetTriggerLabel = computed(() => (props.activeCount > 0 ? `Filters, ${props.activeCount} active` : "Filters"));
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="flex items-center gap-2">
      <UInput
        v-if="searchLabel"
        v-model="search"
        size="lg"
        :leading-icon="AppIcons.search"
        :placeholder="searchPlaceholder"
        :aria-label="searchLabel"
        class="min-w-0 flex-1 lg:w-80 lg:flex-none"
      >
        <template #trailing>
          <UButton
            v-if="search"
            variant="link"
            color="neutral"
            size="sm"
            :icon="AppIcons.close"
            aria-label="Clear search"
            @click="search = ''"
          />
        </template>
      </UInput>

      <!-- Desktop: the filters inline, Reset trailing them. -->
      <AppToolbarSurface v-if="$slots.filters" surface="bar" class="hidden items-center gap-2 lg:flex">
        <slot name="filters" />
        <Transition
          enter-active-class="transition-opacity duration-150 ease-out"
          leave-active-class="transition-opacity duration-150 ease-in"
          enter-from-class="opacity-0"
          leave-to-class="opacity-0"
        >
          <UButton
            v-if="canReset"
            variant="ghost"
            color="neutral"
            size="lg"
            :icon="AppIcons.close"
            label="Reset"
            @click="reset"
          />
        </Transition>
      </AppToolbarSurface>

      <!-- Phones: one button, the same filters as sections of a sheet. -->
      <UDrawer
        v-if="$slots.filters"
        v-model:open="sheetOpen"
        handle-only
        title="Filters"
        :ui="{ body: 'overflow-y-auto' }"
      >
        <UChip
          :show="activeCount > 0"
          :text="activeCount"
          size="3xl"
          class="shrink-0 lg:hidden"
          :class="searchLabel ? '' : 'flex-1'"
        >
          <UButton
            color="neutral"
            active-color="primary"
            :active="activeCount > 0"
            variant="outline"
            size="lg"
            :square="!!searchLabel"
            :block="!searchLabel"
            :icon="AppIcons.filter"
            :label="searchLabel ? undefined : 'Filters'"
            :aria-label="sheetTriggerLabel"
          />
        </UChip>

        <template #body>
          <AppToolbarSurface surface="sheet" class="flex flex-col gap-6">
            <slot name="filters" />
          </AppToolbarSurface>
        </template>

        <template #footer>
          <div class="grid grid-cols-2 gap-2">
            <UButton
              label="Reset"
              variant="subtle"
              color="neutral"
              size="xl"
              class="justify-center"
              :disabled="!canReset"
              @click="reset"
            />
            <UButton
              color="primary"
              variant="solid"
              size="xl"
              :label="showLabel"
              class="justify-center"
              @click="sheetOpen = false"
            />
          </div>
        </template>
      </UDrawer>

      <UButton
        v-if="action"
        size="lg"
        color="primary"
        variant="solid"
        :icon="AppIcons.plus"
        :to="action.to"
        :aria-label="action.label"
        class="ml-auto shrink-0 max-sm:aspect-square max-sm:justify-center max-sm:px-2"
        @click="action.onClick?.()"
      >
        <span class="max-sm:sr-only">{{ action.label }}</span>
      </UButton>
    </div>

    <slot name="chips" />
  </div>
</template>
