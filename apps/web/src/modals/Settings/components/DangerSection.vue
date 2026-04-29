<script setup lang="ts">
import { authClient } from "@/lib/authClient";
import router from "@/router";
import { useModalStore } from "@/stores/modal";
import SectionHeader from "@/components/ui/SectionHeader.vue";
import AlertDialog from "@/components/AlertDialog.vue";

const modalStore = useModalStore();
async function deleteAccount() {
  authClient.deleteUser(
    {},
    {
      onSuccess: () => {
        modalStore.onClose();
        router.push("/login");
      },
    },
  );
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <SectionHeader class="text-destructive">Danger zone</SectionHeader>

    <AlertDialog
      title="Delete Account"
      content-class="max-w-md"
      :onConfirm="deleteAccount"
      confirmText="Delete"
      confirmColor="error"
    >
      <template #trigger>
        <UButton color="error" size="lg" variant="subtle" class="w-full" label="Delete Account" />
      </template>
      <template #body>
        <span class="text-muted">
          Are you sure you want to delete your account? <br />
          <strong>This action cannot be undone.</strong>
        </span>
      </template>
    </AlertDialog>
  </div>
</template>
