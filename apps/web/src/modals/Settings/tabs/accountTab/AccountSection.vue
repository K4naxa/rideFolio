<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import Label from "../../../../components/ui/label/Label.vue";
import { authClient } from "@/lib/authClient.ts";
import { useUser } from "@/lib/queries/user/user-queries";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { userNameSchema, type UserNameInput } from "@repo/validation";
import { useQueryClient } from "@tanstack/vue-query";
import { reactive, ref, useTemplateRef } from "vue";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import SectionHeader from "@/components/ui/SectionHeader.vue";
import AccountTabChangeAvatar from "@/modals/Settings/tabs/accountTab/components/accountTabChangeAvatar.vue";
import type { FormSubmitEvent } from "@nuxt/ui";

const { data: user } = useUser();
const queryClient = useQueryClient();
const toast = useToast();
const showUsernameChangeDialog = ref(false);

const usernameFormRef = useTemplateRef("usernameForm");
const usernameState = reactive<UserNameInput>({
  name: "",
});

async function onUsernameSubmit(event: FormSubmitEvent<UserNameInput>) {
  authClient.updateUser(
    {
      ...event.data,
    },
    {
      onError: (error) => {
        console.error("Error changing username:", error);
        toast.add({
          title: "Failed to change username.",
          description: "Something went wrong, please try again.",
          color: "error",
          icon: AppIcons.error,
        });
      },
      onSuccess: () => {
        toast.add({
          title: "Username updated successfully.",
          color: "success",
        });
        queryClient.invalidateQueries({ queryKey: queryKeys.user.basicProfile });
        showUsernameChangeDialog.value = false;
        Object.assign(usernameState, { name: "" });
      },
    },
  );
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <section-header>Account</section-header>

    <AccountTabChangeAvatar />

    <div class="flex items-center justify-between gap-4">
      <div>
        <Label>Username</Label>
        <span class="text-muted text-sm">{{ user?.name }}</span>
      </div>
      <UButton
        color="neutral"
        variant="outline"
        @click="showUsernameChangeDialog = true"
        label="Change"
      />
    </div>

    <!-- Username dialog -->
    <ResponsiveFormDialog
      :open="showUsernameChangeDialog"
      @update:open="
        (val) => (val ? (showUsernameChangeDialog = val) : (showUsernameChangeDialog = false))
      "
      title="Change Username"
      description="Update your account username."
    >
      <UForm
        ref="usernameForm"
        :schema="userNameSchema"
        :state="usernameState"
        @submit="onUsernameSubmit"
        class="flex flex-col gap-4"
      >
        <UFormField name="name" label="Username" required>
          <UInput
            v-model="usernameState.name"
            type="text"
            :placeholder="user?.name"
            class="w-full"
          />
        </UFormField>
      </UForm>

      <template #footer>
        <UButton label="Update Username" loading-auto @click="usernameFormRef?.submit()" />
      </template>
    </ResponsiveFormDialog>
  </div>
</template>
