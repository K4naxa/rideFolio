<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import Button from "../../../../components/ui/button/Button.vue";
import Label from "../../../../components/ui/label/Label.vue";
import Spinner from "../../../../components/ui/spinner/Spinner.vue";
import { authClient } from "@/lib/authClient.ts";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { nameSchema } from "@repo/validation";
import { useQueryClient } from "@tanstack/vue-query";
import { useForm } from "vee-validate";
import { ref } from "vue";
import { toast } from "vue-sonner";
import SectionHeader from "@/components/ui/SectionHeader.vue";
import FormInput from "@/components/forms/FormInput.vue";
import AccountTabChangeAvatar from "@/modals/Settings/tabs/accountTab/components/accountTabChangeAvatar.vue";

const { user } = useCurrentUser();
const queryClient = useQueryClient();
const showUsernameChangeDialog = ref(false);

const { handleSubmit: handleUsernameSubmit, isSubmitting: isSubmittingUsername } = useForm({
  validationSchema: nameSchema,
  initialValues: {
    name: "",
  },
});

const onUsernameSubmit = handleUsernameSubmit(async (values) => {
  authClient.updateUser(
    {
      ...values,
    },
    {
      onError: (error) => {
        console.error("Error changing username:", error);
        toast.error("Failed to change username. Please try again.");
      },
      onSuccess: () => {
        toast.success("Username updated successfully.");
        queryClient.invalidateQueries({ queryKey: queryKeys.user.basicProfile });
        showUsernameChangeDialog.value = false;
      },
    },
  );
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <section-header>Account</section-header>

    <AccountTabChangeAvatar />

    <div class="flex items-center justify-between gap-4">
      <div>
        <Label>Username</Label>
        <span class="text-muted-foreground text-sm">{{ user?.name }}</span>
      </div>
      <UButton color="neutral" variant="outline" @click="showUsernameChangeDialog = true" label="Change" />
    </div>

    <!-- Username dialog -->
    <ResponsiveFormDialog
      :open="showUsernameChangeDialog"
      @update:open="(val) => (val ? (showUsernameChangeDialog = val) : (showUsernameChangeDialog = false))"
      title="Change Username"
      description="Update your account username."
    >
      <form @submit="onUsernameSubmit" class="flex flex-col gap-4">
        <FormInput type="text" name="name" :placeholder="user?.name || 'Username'" />
      </form>

      <template #footer>
        <Button variant="outline" type="button" @click="showUsernameChangeDialog = false"> Cancel </Button>
        <Button type="button" @click="onUsernameSubmit" :disabled="isSubmittingUsername">
          <span v-if="isSubmittingUsername" class="flex items-center gap-2"> <Spinner /> Updating </span>
          <span v-else>Update</span>
        </Button>
      </template>
    </ResponsiveFormDialog>
  </div>
</template>
