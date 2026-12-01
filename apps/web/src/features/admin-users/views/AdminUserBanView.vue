<script setup lang="ts">
/**
 * /admin/users/:userId/ban — block a user from signing in for a while or for
 * good. The API bans through Better Auth, which also signs them out everywhere.
 * The reason stays with admins: the user only sees a generic message.
 */
import { reactive, ref, useTemplateRef } from "vue";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useToast } from "@nuxt/ui/composables";
import { ADMIN_BAN_DURATIONS, adminBanDurations, adminBanUserSchema, type AdminBanUserInput } from "@repo/validation";
import { AppIcons } from "@/assets/AppIcons.ts";
import { applyServerError } from "@/lib/api.ts";
import { useOverlay } from "@/lib/overlay/overlayRoutes.ts";
import OverlayPage from "@/lib/overlay/OverlayPage.vue";
import FormError from "@/components/forms/FormError.vue";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import { useAdminUser } from "../queries/admin-users-queries.ts";
import { useAdminUserBan } from "../queries/admin-users-mutations.ts";

const props = defineProps<{ userId: string }>();

const toast = useToast();
const { close } = useOverlay();
const { data: user } = useAdminUser(() => props.userId);
const { mutateAsync: ban } = useAdminUserBan();

const formRef = useTemplateRef("form");
const formError = ref<string | null>(null);
const state = reactive<AdminBanUserInput>({ duration: "7d", reason: "" });

const durations = adminBanDurations.map((value) => ({ value, label: ADMIN_BAN_DURATIONS[value].label }));

async function onSubmit(event: FormSubmitEvent<AdminBanUserInput>) {
  formError.value = null;
  try {
    await ban({ userId: props.userId, ...event.data });
    toast.add({ title: `${user.value?.name ?? "User"} is banned`, color: "success" });
    close();
  } catch (error) {
    applyServerError(error, formRef, formError);
  }
}
</script>

<template>
  <OverlayPage
    dismiss="close"
    title="Ban user"
    description="They're signed out everywhere and can't sign in until the ban ends."
    content-class="max-w-lg"
  >
    <div v-if="user" class="flex items-center gap-3 rounded-xl border border-default px-3 py-2.5">
      <UserAvatar :name="user.name" :image="user.image" class="size-9 rounded-lg" />
      <div class="flex min-w-0 flex-col">
        <span class="truncate text-sm font-medium text-highlighted">{{ user.name }}</span>
        <span class="truncate text-xs text-muted">{{ user.email }}</span>
      </div>
    </div>

    <UForm ref="form" :schema="adminBanUserSchema" :state="state" class="flex flex-col gap-5" @submit="onSubmit">
      <FormError :message="formError" />

      <UFormField label="Length" name="duration">
        <URadioGroup
          v-model="state.duration"
          :items="durations"
          variant="table"
          orientation="horizontal"
          indicator="hidden"
          class="w-full"
          :ui="{ item: 'flex-1 items-center justify-center px-2 py-2.5 whitespace-nowrap' }"
        />
      </UFormField>

      <UFormField label="Reason" name="reason" required help="Only admins see this. The user gets a generic message.">
        <UTextarea
          v-model="state.reason"
          placeholder="What happened"
          :rows="3"
          maxlength="500"
          autoresize
          class="w-full"
        />
      </UFormField>

      <button type="submit" class="hidden" />
    </UForm>

    <template #footer>
      <UButton
        label="Ban user"
        color="error"
        variant="solid"
        :icon="AppIcons.ban"
        loading-auto
        class="w-full justify-center sm:w-auto"
        @click="formRef?.submit()"
      />
    </template>
  </OverlayPage>
</template>
