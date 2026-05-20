<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import ResponsiveSelect from "@/components/forms/ResponsiveSelect.vue";

import { useGroupInviteUser } from "@/lib/queries/groups/group-mutations";
import {
  GROUP_MEMBER_ROLES,
  type GroupDetails,
  GroupInviteSchema,
  type GroupInviteValues,
  type GroupMemberRoleCode,
} from "@repo/validation";
import { isAxiosError } from "axios";
import { reactive, useTemplateRef, watch } from "vue";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useToast } from "@nuxt/ui/composables";

const GROUP_MEMBER_ROLE_OPTIONS: { label: string; value: GroupMemberRoleCode }[] = Object.values(GROUP_MEMBER_ROLES)
  .map((role) => ({
    label: role.label,
    value: role.code as GroupMemberRoleCode,
  }))
  .filter((option) => option.value !== "OWNER");

const open = defineModel<boolean>();
const props = defineProps<{
  group: GroupDetails | undefined;
}>();

const { mutateAsync: sendGroupInvite } = useGroupInviteUser();

//  Custom validation that extends the base Group invite schema,
//  Validate that the user is not already a member of the group or an invitation has already been sent to this email,
const validationSchema = GroupInviteSchema.refine(
  (data) => !props.group?.members.some((member) => member.user.email === data.email),
  {
    message: "This user is already a member of this group.",
    path: ["email"],
  },
).refine((data) => !(props.group?.invites ?? []).some((invite) => invite.email === data.email), {
  message: "An invite has already been sent to this email.",
  path: ["email"],
});

// Form variables
const formEl = useTemplateRef("form");
const initialValues = (): GroupInviteValues => ({
  groupId: props.group?.id ?? "",
  email: "",
  roleToGrant: "MEMBER",
});
const formState = reactive<GroupInviteValues>(initialValues());

async function onSubmit(values: FormSubmitEvent<GroupInviteValues>) {
  const toast = useToast();
  try {
    await sendGroupInvite(values.data);
    toast.add({
      title: "Group invite sent!",
      description: "The user has been invited to the group.",
      color: "success",
    });
    open.value = false;
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) {
      formEl.value?.setErrors([{ name: "email", message: "No user found with this email." }]);
      return;
    }
    throw error; // let unexpected errors surface
  }
}

watch(open, (isOpen) => {
  if (!isOpen) return;
  Object.assign(formState, initialValues());
});
</script>

<template>
  <ResponsiveFormDialog v-model:open="open" title="Invite Member" description="Invite a new member to your group">
    <template #default>
      <UForm
        ref="form"
        :schema="validationSchema"
        :state="formState"
        @submit="onSubmit"
        class="space-y-4"
        :validate-on="[]"
      >
        <UFormField name="email" label="Email">
          <UInput type="email" v-model="formState.email" placeholder="user@example.com" class="w-full" />
        </UFormField>
        <UFormField name="roleToGrant" label="Role">
          <ResponsiveSelect
            :items="GROUP_MEMBER_ROLE_OPTIONS"
            value-key="value"
            v-model="formState.roleToGrant"
            triggerClass="w-full"
          />
        </UFormField>
      </UForm>
    </template>
    <template #footer>
      <UButton @click="formEl?.submit()" data-cy="submit-btn" loadingAuto label="Send Invite" />
    </template>
  </ResponsiveFormDialog>
</template>
