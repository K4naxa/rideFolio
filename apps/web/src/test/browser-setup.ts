import { config } from "vitest-browser-vue";
import ui from "@nuxt/ui/vue-plugin";
import "@/assets/main.css";

// Project-wide default for every component test (Vue Test Utils `config.global`).
//
// Only STATELESS globals belong here, because `config.global` is evaluated once
// and shared across the whole run. Nuxt UI registers components/icons (UButton,
// UCheckbox, Icon…) with no per-test state, so sharing it is correct — and it's
// needed by virtually every component, so installing it once avoids repetition.
//
// Stateful plugins (Pinia, Vue Query, Router) are deliberately NOT here — they
// get a fresh instance per render in renderWithApp.ts to keep tests isolated.
config.global.plugins = [ui];
