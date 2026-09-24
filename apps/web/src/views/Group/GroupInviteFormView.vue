<script setup lang="ts">
import { computed, reactive, ref, useTemplateRef, watch } from "vue";
import { useRouter } from "vue-router";
import { isAxiosError } from "axios";
import {
  GROUP_MEMBER_ROLES,
  groupInviteSchema,
  type GroupInviteInput,
  type GroupMemberRoleCode,
} from "@repo/validation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useToast } from "@nuxt/ui/composables";
import { useGroupInviteUser } from "@/lib/queries/groups/group-mutations";
import { useGroupDetails } from "@/lib/queries/groups/group-queries";
import { useResponsiveFormNavigation } from "@/lib/composables/useResponsiveFormNavigation.ts";
import { applyServerError } from "@/lib/api";
import { AppIcons } from "@/assets/AppIcons.ts";
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import FormError from "@/components/forms/FormError.vue";

/** The group to invite into, from `/groups/:groupId/invite`. */
const props = defineProps<{ groupId: string }>();

// Owner can only be handed over from the members list, never granted by invite.
const ROLE_ITEMS = Object.values(GROUP_MEMBER_ROLES)
  .filter((role) => role.code !== "OWNER")
  .map((role) => ({
    label: role.label,
    description: role.description,
    value: role.code as GroupMemberRoleCode,
  }));

const router = useRouter();
const toast = useToast();
const { goBack } = useResponsiveFormNavigation(router);

const { data: group } = useGroupDetails(computed(() => props.groupId));
const { mutateAsync: sendGroupInvite } = useGroupInviteUser();

// Extends the base invite schema: not already a member, and no invite already pending.
const validationSchema = groupInviteSchema
  .refine((data) => !group.value?.members.some((member) => member.user.email === data.email), {
    message: "This person is already a member of the group.",
    path: ["email"],
  })
  .refine((data) => !(group.value?.invites ?? []).some((invite) => invite.email === data.email), {
    message: "This email already has a pending invite. Cancel it from the group page to send a new one.",
    path: ["email"],
  });

const formRef = useTemplateRef("form");
const formError = ref<string | null>(null);

const formState = reactive<GroupInviteInput>({
  groupId: props.groupId,
  email: "",
  roleToGrant: "MEMBER",
});

// The same view instance can be reused across groups when navigating between invite routes.
watch(
  () => props.groupId,
  (groupId) => (formState.groupId = groupId),
);

async function onSubmit(event: FormSubmitEvent<GroupInviteInput>) {
  formError.value = null;
  try {
    await sendGroupInvite(event.data);
    goBack();
  } catch (error) {
    // Invites only go to existing accounts; the API answers 404 when the email has none.
    if (isAxiosError(error) && error.response?.status === 404) {
      formRef.value?.setErrors([
        {
          name: "email",
          message: "No RideFolio account uses this email. Ask them to sign up, then invite them again.",
        },
      ]);
      return;
    }
    applyServerError(error, formRef, formError);
  }
}
</script>

<template>
  <ResponsiveFormDialog
    :open="true"
    @close="goBack()"
    :title="group ? `Invite to ${group.name}` : 'Invite member'"
    eyebrow="Group"
    eyebrow-class="text-primary bg-primary/10"
    icon="users"
    submit-label="Send"
    submit-data-cy="submit-btn"
    @submit="formRef?.submit()"
  >
    <UForm
      ref="form"
      :schema="validationSchema"
      :state="formState"
      @submit="onSubmit"
      class="flex flex-col gap-4"
      :validate-on="[]"
    >
      <FormError :message="formError" />

      <UFormField name="email" label="Email address" required help="They need a RideFolio account with this email.">
        <UInput
          type="email"
          v-model="formState.email"
          placeholder="name@example.com"
          autocomplete="off"
          autofocus
          :leading-icon="AppIcons.mail"
          class="w-full"
        />
      </UFormField>

      <UFormField name="roleToGrant" label="Role">
        <URadioGroup
          v-model="formState.roleToGrant"
          :items="ROLE_ITEMS"
          variant="card"
          :ui="{ fieldset: 'grid grid-cols-2 gap-2' }"
        />
      </UFormField>

      <div v-if="group?.invites?.length" class="flex flex-col gap-2">
        <AppMonoLabel>Already invited · {{ group.invites.length }}</AppMonoLabel>
        <div class="flex flex-wrap gap-1.5">
          <UBadge
            v-for="invite in group.invites"
            :key="invite.id"
            color="neutral"
            variant="subtle"
            :icon="AppIcons.mail"
            :label="invite.email"
          />
        </div>
      </div>

      <button type="submit" class="hidden" />
    </UForm>

    <template #footer>
      <UButton
        @click="formRef?.submit()"
        loading-auto
        color="primary"
        variant="solid"
        data-cy="submit-btn"
        label="Send invite"
        class="ml-auto w-full justify-center sm:w-auto"
      />
    </template>
  </ResponsiveFormDialog>
</template>
