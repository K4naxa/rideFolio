import "./assets/main.css";

import { createApp } from "vue";
import { createPinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";

import App from "./App.vue";
import router from "./router";
import { VueQueryPlugin } from "@tanstack/vue-query";
import { useThemeStore } from "@/stores/theme";
import ui from "@nuxt/ui/vue-plugin";
import { revealSplash } from "@/lib/relaunch/splash";
// Registers the service worker on every page; the update prompt lives in AuthLayout.
import "@/lib/composables/usePwa.ts";

const app = createApp(App);
const pinia = createPinia();
pinia.use(piniaPluginPersistedstate);
app.use(ui);
app.use(pinia);
app.use(router);
app.use(VueQueryPlugin, {
  enableDevtoolsV6Plugin: true,
});

const themeStore = useThemeStore();
themeStore.initialize();

app.mount("#app");
// After an update relaunch, the splash stays up until the first route (and its guards) has resolved.
void router.isReady().finally(revealSplash);
