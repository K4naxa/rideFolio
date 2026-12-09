<script setup lang="ts">
/**
 * AppSectionHeader — the one way a region of a screen gets a title.
 *
 * THE RULE
 *  - `section` (default) titles a block of a page: 16px semibold, an optional
 *    dimmed count, and an optional trailing action — pass `to` for the standard
 *    "View all ›" link, or put a button/filter in `#actions`. No icon tiles: the
 *    content below already says what it is, and a 32px tile next to 16px text
 *    pulls the eye off the title. It sits outside the card it titles; the parent
 *    spaces it from the content with `gap-3`.
 *  - `caption` is the uppercase mono eyebrow. Only for sidebar group labels and
 *    sub-groups inside a panel (the todo rail) — never for page sections or form
 *    field labels, or it stops meaning anything.
 *
 * `section` reserves the height of a small button, so a header with an action
 * and one without put their content at the same offset.
 *
 * ACCESSIBILITY
 * Renders a real heading: `h2` for sections (they sit under the page `h1`), `h3`
 * for captions. Override `as` to match the surrounding outline. The count is
 * inside the heading so it is read with the title ("Open 3").
 */
import { computed, type HTMLAttributes } from "vue";
import type { RouteLocationRaw } from "vue-router";
import { cn } from "@/lib/utils.ts";

const props = withDefaults(
  defineProps<{
    /** Title text. Omit and use the default slot for richer content. */
    title?: string;
    variant?: "section" | "caption";
    /** Dimmed number after the title — data about the section, not its name. */
    count?: number | string | null;
    /** Renders the standard trailing "View all ›" link. */
    to?: RouteLocationRaw;
    linkLabel?: string;
    /** Heading level. Defaults to `h2` for sections, `h3` for captions. */
    as?: string;
    /** Caption only: `sm` (12px) gives a standalone caption more presence. */
    size?: "xs" | "sm";
    class?: HTMLAttributes["class"];
  }>(),
  { variant: "section", linkLabel: "View all", size: "xs" },
);

const tag = computed(() => props.as ?? (props.variant === "section" ? "h2" : "h3"));
const hasCount = computed(() => props.count !== undefined && props.count !== null);
</script>

<template>
  <div
    :class="
      cn(
        'flex justify-between gap-3',
        props.variant === 'section' ? 'min-h-8 items-center' : 'items-baseline',
        props.class,
      )
    "
  >
    <component
      :is="tag"
      v-if="props.variant === 'section'"
      class="flex min-w-0 items-baseline gap-2 text-base leading-tight font-semibold tracking-normal text-highlighted"
    >
      <span class="truncate"
        ><slot>{{ props.title }}</slot></span
      >
      <!-- Explicit space: without it the heading is announced as "Open3". -->
      <template v-if="hasCount">
        {{ " " }}<span class="text-sm font-medium text-dimmed tabular-nums">{{ props.count }}</span>
      </template>
    </component>

    <AppMonoLabel v-else :as="tag" :size="props.size">
      <slot>{{ props.title }}</slot>
    </AppMonoLabel>

    <div v-if="$slots.actions || props.to" class="flex shrink-0 items-center gap-1">
      <slot name="actions" />
      <ULink
        v-if="props.to"
        :to="props.to"
        class="inline-flex items-center gap-0.5 text-sm font-medium text-muted transition-colors hover:text-highlighted"
      >
        {{ props.linkLabel }}
        <Icon name="chevronRight" class="size-4" />
      </ULink>
    </div>
  </div>
</template>
