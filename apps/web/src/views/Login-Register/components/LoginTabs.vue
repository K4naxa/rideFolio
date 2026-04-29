<script lang="ts" setup>
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { type TabsItem } from "@nuxt/ui";

const route = useRoute();
const router = useRouter();

const items: TabsItem[] = [
  {
    label: "Log In",
    value: "login",
  },
  {
    label: "Sign Up",
    value: "register",
  },
];

const active = computed({
  get() {
    return (route.name as string) || "login";
  },
  set(tab: string) {
    router.push({ name: tab });
  },
});
</script>

<template>
  <UTabs v-model="active" :items="items" :content="false" class="w-fit" />
</template>
