import { ref } from "vue";
import type { FormInputEvents } from "@nuxt/ui";

/**
 * Validation that stays quiet until the user actually tries to submit.
 *
 * Tabbing through a fresh entry form should not light every field up red before
 * anything has been asked of it, so nothing validates up front. Once a submit
 * attempt fails the fields are no longer speculative — the user has been told
 * what is wrong and is now fixing it, so from that point the form follows along
 * live. Making them re-submit to find out whether a correction landed is what
 * makes a form feel unresponsive.
 */
export function useEagerValidation() {
  const validateOn = ref<FormInputEvents[]>([]);

  return {
    /** Bind to the form's `validate-on` prop. */
    validateOn,
    /** Bind to the form's `@error` — a failed submit switches validation on. */
    onValidationError: () => {
      validateOn.value = ["input", "blur", "change"];
    },
    /** Call wherever the form is reset, so the next entry starts quiet again. */
    resetValidation: () => {
      validateOn.value = [];
    },
  };
}