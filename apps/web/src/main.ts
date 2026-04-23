import "./assets/main.css";
import "vue-sonner/style.css";

import { createApp } from "vue";
import { createPinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";

import App from "./App.vue";
import router from "./router";
import { VueQueryPlugin } from "@tanstack/vue-query";
import { useThemeStore } from "@/stores/theme";
import ui from "@nuxt/ui/vue-plugin";

import { autoAnimatePlugin } from "@formkit/auto-animate/vue";

const app = createApp(App);
const pinia = createPinia();
pinia.use(piniaPluginPersistedstate);
app.use(ui);
app.use(pinia);
app.use(router);
app.use(VueQueryPlugin, {
  enableDevtoolsV6Plugin: true,
});
app.use(autoAnimatePlugin);

const themeStore = useThemeStore();
themeStore.initialize();

app.mount("#app");
