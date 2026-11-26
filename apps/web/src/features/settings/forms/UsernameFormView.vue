<script setup lang="ts">
import { reactive, useTemplateRef } from "vue";
import { useQueryClient } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import type { FormSubmitEvent } from "@nuxt/ui";
import { userNameSchema, type UserNameInput } from "@repo/validation";
import { authClient } from "@/lib/authClient.ts";
import { useUser } from "@/lib/queries/user/user-queries";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { useOverlay } from "@/lib/overlay/overlayRoutes.ts";
import OverlayPage from "@/lib/overlay/OverlayPage.vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const section = { name: "SettingsProfile" };

const { data: user } = useUser();
const queryClient = useQueryClient();
const toast = useToast();
const { back } = useOverlay();

const form = useTemplateRef("form");
const state = reactive<UserNameInput>({ name: "" });

async function onSubmit(event: FormSubmitEvent<UserNameInput>) {
  await authClient.updateUser(
    { ...event.data },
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
        toast.add({ title: "Username updated successfully.", color: "success" });
        void queryClient.invalidateQueries({ queryKey: queryKeys.user.basicProfile });
        void back(section);
      },
    },
  );
}
</script>

<template>
  <OverlayPage title="Change username" :back-to="section">
    <UForm ref="form" :schema="userNameSchema" :state="state" class="flex flex-col gap-5" @submit="onSubmit">
      <UFormField name="name" label="Username" required>
        <UInput v-model="state.name" type="text" autocomplete="name" :placeholder="user?.name" class="w-full" />
      </UFormField>
    </UForm>

    <template #footer>
      <UButton label="Update username" loading-auto class="justify-center" @click="form?.submit()" />
    </template>
  </OverlayPage>
</template>
