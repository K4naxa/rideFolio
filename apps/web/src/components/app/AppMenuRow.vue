<script setup lang="ts">
/**
 * AppMenuRow — one tappable row in a menu surface.
 *
 * WHAT IT IS
 * The row shared by every drawer and sheet menu in the app: an icon tile, a
 * label with optional description, and a trailing region. It paints no border
 * and no elevation — the surface underneath shows through until you touch it,
 * at which point the whole row lights up as one band.
 *
 * USE IT FOR
 *  - Mobile drawer menus (profile, settings, entity action sheets)
 *  - Any list of *choices* — things that navigate, open, or act
 *
 * DO NOT USE IT FOR
 *  - Lists of *data* — vehicles, timeline entries, notes. Those are
 *    AppItemCard, an elevated pill with a border. The distinction: a menu row
 *    is a verb, a list row is a noun.
 *  - Label/value pairs in a detail panel — that is AppDetailRow.
 *
 * VARIANTS
 * `navigation` (default) trails a chevron that nudges on hover — it promises
 * another surface. `action` drops it, because "Mark done" goes nowhere and a
 * chevron there is a lie.
 *
 * ACCESSIBILITY
 * Renders a real `<button>` by default, or a RouterLink when given `to`. Both
 * are focusable, announced, and keyboard-operable — the `<li @click>` rows this
 * component replaces were none of those. Rows are 56px tall regardless of
 * whether they carry a description, which clears the 44px touch target and
 * keeps a mixed list on one rhythm. Children are phrasing elements, so the
 * `<button>` root stays valid HTML.
 */
import { type Component, computed, type HTMLAttributes } from "vue";
import { RouterLink, type RouteLocationRaw } from "vue-router";
import Icon, { type IconProps } from "@/components/icons/Icon.vue";
import { cn } from "@/lib/utils.ts";
import type { DropdownMenuItem } from "@nuxt/ui";

const props = withDefaults(
  defineProps<{
    label: string;
    /** Second line. Say what the row leads to, not what it is called again. */
    description?: string;
    /**
     * An Icon.vue name, or a Lucide component straight off AppIcons — the same
     * value a Nuxt UI item takes, so one menu array can feed both surfaces.
     * Omit and pass `#leading` instead for an avatar or swatch.
     */
    icon?: IconProps["name"] | Component;
    /** Tile tint, same strings as a DropdownMenuItem's iconClass. */
    iconClass?: HTMLAttributes["class"];
    /** `navigation` trails a chevron; `action` performs and closes. */
    variant?: "navigation" | "action";
    /** Renders a RouterLink. Leave unset for rows that open a drawer or modal. */
    to?: RouteLocationRaw;
    /** Escape hatch for `li`, `a`, or a component. Prefer the default. */
    as?: string | Component;
    disabled?: boolean;
    class?: HTMLAttributes["class"];

    size?: "sm" | "default";
    color?: DropdownMenuItem["color"];
  }>(),
  { variant: "navigation", as: "button", size: "default", color: "neutral" },
);

const component = computed(() => (props.to ? RouterLink : props.as));
const isButton = computed(() => !props.to && props.as === "button");
</script>

<template>
  <UButton
    :color="props.color"
    variant="ghost"
    :is="component"
    :to="props.to"
    :type="isButton ? 'button' : undefined"
    :disabled="isButton && props.disabled ? true : undefined"
    :aria-disabled="!isButton && props.disabled ? 'true' : undefined"
    :class="
      cn(
        'group/menu-row flex min-h-14 w-full items-center gap-3.5 rounded-xl px-2 py-2 text-left',
        'hover:bg-elevated active:bg-accented/50',
        'focus-visible:ring-primary/50 focus-visible:ring-2 focus-visible:outline-none',
        props.disabled && 'pointer-events-none opacity-50',
        props.size === 'sm' && 'min-h-12 py-1.5',
        props.class,
      )
    "
  >
    <slot name="leading">
      <span
        v-if="props.icon"
        :class="
          cn(
            'grid size-9 shrink-0 place-items-center rounded-lg ',
            'bg-accented text-toned',
            props.color !== 'neutral' && 'bg-' + props.color + '/10 text-' + props.color,
            props.iconClass,
          )
        "
      >
        <Icon v-if="typeof props.icon === 'string'" :name="props.icon" class="size-4.5" />
        <component :is="props.icon" v-else class="size-4.5" />
      </span>
    </slot>

    <span class="min-w-0 flex-1">
      <slot>
        <span class="block truncate text-sm font-medium">{{ props.label }}</span>
        <span v-if="props.description" class="text-muted mt-0.5 block truncate text-xs">
          {{ props.description }}
        </span>
      </slot>
    </span>

    <span class="ml-auto flex shrink-0 items-center gap-2.5">
      <!-- Count, badge or timestamp — sits left of the chevron -->
      <slot name="trailing" />
      <Icon
        v-if="props.variant === 'navigation'"
        name="chevronRight"
        class="text-dimmed size-4 transition-transform duration-150 group-hover/menu-row:translate-x-0.5"
      />
    </span>
  </UButton>
</template>
