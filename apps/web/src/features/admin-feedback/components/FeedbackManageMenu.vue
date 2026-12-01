<script setup lang="ts">
/**
 * The ⋯ menu on a report: the rarely used actions, kept out of the triage bar.
 * A dropdown on desktop, a sheet on phones (ResponsiveDropdown). Delete asks
 * first, since it can't be undone.
 */
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import type { DropdownMenuItem } from "@nuxt/ui";
import { AppIcons } from "@/assets/AppIcons.ts";
import ResponsiveDropdown from "@/components/forms/ResponsiveDropdown.vue";
import ResponsiveDialog from "@/components/ResponsiveDialog.vue";
import type { AdminFeedback } from "@repo/validation";

const props = defineProps<{ item: AdminFeedback }>();
const emit = defineEmits<{ delete: [] }>();

const router = useRouter();
const confirmOpen = ref(false);

const items = computed<DropdownMenuItem[]>(() => [
  {
    label: "Open user",
    icon: AppIcons.user,
    onSelect: () => router.push({ name: "admin-user", params: { userId: props.item.user.id } }),
  },
  { label: "Delete feedback", icon: AppIcons.trash, color: "error", onSelect: () => (confirmOpen.value = true) },
]);

function confirmDelete() {
  confirmOpen.value = false;
  emit("delete");
}
</script>

<template>
  <ResponsiveDropdown :title="item.user.name" :description="item.user.email" :items="items">
    <UButton :icon="AppIcons.dotsHorizontal" variant="ghost" color="neutral" aria-label="More actions" />
  </ResponsiveDropdown>

  <ResponsiveDialog v-model:open="confirmOpen" title="Delete feedback">
    <p class="text-sm text-muted">
      <span class="font-medium text-highlighted">{{ item.user.name }}</span
      >'s report and its attachments are deleted for good.
    </p>
    <template #footer>
      <UButton color="neutral" variant="outline" label="Cancel" @click="confirmOpen = false" />
      <UButton color="error" variant="solid" label="Delete" @click="confirmDelete" />
    </template>
  </ResponsiveDialog>
</template>
