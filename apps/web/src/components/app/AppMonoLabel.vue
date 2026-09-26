<script setup lang="ts">
/**
 * AppMonoLabel — the design's micro label.
 *
 * WHAT IT IS
 * The single most repeated style in the design canvases (265 occurrences):
 * uppercase IBM Plex Mono, wide tracking, dimmed. It is the caption that sits
 * above every card, section, stat and field.
 *
 * USE IT FOR
 *  - The small caption above a value or group ("TOTAL COST", "LAST SERVICE")
 *  - Section captions, via AppSectionHeader which wraps this
 *  - Table headers and list-group headings written in markup
 *  - Any label that is metadata about content rather than content itself
 *
 * DO NOT USE IT FOR
 *  - Form field labels — UFormField already applies `mono-label` through the
 *    Nuxt UI theme in vite.config.ts. Wrapping it again double-styles it.
 *  - Body copy, or anything the user reads as a sentence. Wide-tracked
 *    uppercase is unreadable past ~4 words.
 *  - Values. Numbers and data belong in AppMetric or the `mono-data` utility.
 *
 * RELATED
 * The `mono-label` CSS utility in main.css is the same treatment for contexts
 * that can only take a class string (the Nuxt UI theme slots in
 * vite.config.ts). This component intentionally composes the classes itself
 * rather than applying `mono-label`, so that `tone` can override the colour
 * without depending on utility ordering in the generated stylesheet. If you
 * change one, change the other.
 */
import { type HTMLAttributes } from "vue";
import { cn } from "@/lib/utils.ts";

type Tone = "dimmed" | "muted" | "default" | "highlighted" | "primary";

const props = withDefaults(
  defineProps<{
    /**
     * Element to render. Keep `span` for captions; use a heading level only
     * when the label genuinely titles a section, so screen-reader users get a
     * usable document outline.
     */
    as?: string;
    /** `xs` is the design default (10px). `sm` (12px) for standalone headings. */
    size?: "xs" | "sm";
    /** `dimmed` is the design default. Step up only to signal active state. */
    tone?: Tone;
    class?: HTMLAttributes["class"];
  }>(),
  { as: "span", size: "xs", tone: "dimmed" },
);

const TONE: Record<Tone, string> = {
  dimmed: "text-dimmed",
  muted: "text-muted",
  default: "text-default",
  highlighted: "text-highlighted",
  primary: "text-primary",
};
</script>

<template>
  <component
    :is="props.as"
    :class="
      cn(
        'font-mono leading-none font-medium tracking-widest uppercase',
        props.size === 'sm' ? 'text-xs' : 'text-2xs',
        TONE[props.tone],
        props.class,
      )
    "
  >
    <slot />
  </component>
</template>
