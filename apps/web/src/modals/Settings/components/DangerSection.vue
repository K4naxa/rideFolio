<script setup lang="ts">
import { AlertDialogHeader } from "@/components/ui/alert-dialog";
import AlertDialog from "@/components/ui/alert-dialog/AlertDialog.vue";
import AlertDialogAction from "@/components/ui/alert-dialog/AlertDialogAction.vue";
import AlertDialogCancel from "@/components/ui/alert-dialog/AlertDialogCancel.vue";
import AlertDialogContent from "@/components/ui/alert-dialog/AlertDialogContent.vue";
import AlertDialogDescription from "@/components/ui/alert-dialog/AlertDialogDescription.vue";
import AlertDialogFooter from "@/components/ui/alert-dialog/AlertDialogFooter.vue";
import AlertDialogTrigger from "@/components/ui/alert-dialog/AlertDialogTrigger.vue";
import Button from "@/components/ui/button/Button.vue";
import { authClient } from "@/lib/authClient";
import router from "@/router";
import { useModalStore } from "@/stores/modal";
import SectionHeader from "@/components/ui/SectionHeader.vue";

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

    <AlertDialog>
      <AlertDialogTrigger aschild>
        <Button variant="destructive" type="button" class="w-full"> Delete Account Permanently </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader> Delete Account </AlertDialogHeader>

        <AlertDialogDescription>
          Are you sure you want to delete your account? This action cannot be undone.
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel> Cancel </AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            @click="deleteAccount"
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
