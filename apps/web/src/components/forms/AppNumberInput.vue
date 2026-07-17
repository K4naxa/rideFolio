<script setup lang="ts">
import { ref, watch } from "vue";
import { parseDecimalInput, sanitizeDecimalInput } from "@/lib/utils.ts";

const model = defineModel<number | undefined>();

/**
 * The field is driven by the text the user typed, never by the parsed number.
 * Feeding the number back in on every keystroke swallows the characters you have
 * to type *through* to reach a decimal: the separator itself ("12," parses to 12,
 * which re-renders as "12" and eats the comma) and trailing zeros ("1,50" collapsing
 * to "1,5" mid-word). Parsing stays one-way — text in, number out.
 */
const draft = ref(model.value === undefined ? "" : String(model.value));

function onInput(value: string | number) {
  draft.value = sanitizeDecimalInput(String(value));
  model.value = parseDecimalInput(draft.value);
}

function onBlur() {
  // Tidy the leftovers of typing once the field is done — a dangling "12," or a lone "-".
  draft.value = model.value === undefined ? "" : draft.value.replace(/[.,]$/, "");
}

// Writes from outside (an auto-calculated total, an edited refill's prefill, a reset)
// replace the draft — but only when they disagree with what is already on screen, so
// they never reformat the value the user is still typing.
watch(model, (value) => {
  if (value === parseDecimalInput(draft.value)) return;
  draft.value = value === undefined ? "" : String(value);
});
</script>

<template>
  <!-- type=text, not number: a number input reports a half-typed value ("12,") as an
       empty string, which loses the keystroke. inputmode=decimal still gets mobile
       the numeric keypad. -->
  <UInput :model-value="draft" type="text" inputmode="decimal" @update:model-value="onInput" @blur="onBlur">
    <template v-if="$slots.leading" #leading>
      <slot name="leading" />
    </template>
    <template v-if="$slots.trailing" #trailing>
      <slot name="trailing" />
    </template>
  </UInput>
</template>
