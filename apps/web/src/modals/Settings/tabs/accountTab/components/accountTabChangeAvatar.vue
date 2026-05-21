<script setup lang="ts">
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { computed, ref } from "vue";
import { useUserImageDelete, useUserImageUpdate } from "@/lib/queries/user/user-mutations.ts";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import ResponsiveDropdown from "@/components/forms/ResponsiveDropdown.vue";
import Label from "../../../../../components/ui/label/Label.vue";
import { safeParse, treeifyError } from "zod";
import { profileImageSchema } from "@repo/validation";

const { user } = useCurrentUser();
const toast = useToast();
const hasAvatar = computed(() => !!user.value?.image);
const fileInputRef = ref<HTMLInputElement | null>(null);

const { mutateAsync: updateImage } = useUserImageUpdate();
const { mutate: deleteImage } = useUserImageDelete();

async function onFileSelected(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;

  // Validate the file against the schema
  const result = safeParse(profileImageSchema, file);
  if (!result.success) {
    const message = treeifyError(result.error).errors[0];
    toast.add({
      title: message,
      color: "error",
      icon: AppIcons.error,
    });
    return;
  }

  await updateImage(
    { image: file },
    {
      onError: () =>
        toast.add({
          title: "Failed to update avatar. ",
          description: "Something went wrong, please try again later.",
          color: "error",
          icon: AppIcons.error,
        }),
      onSuccess: () =>
        toast.add({
          title: "Avatar updated successfully.",
          color: "success",
        }),
    },
  );

  // Reset so the same file can be re-selected
  if (fileInputRef.value) fileInputRef.value.value = "";
}

function removeAvatar() {
  deleteImage(undefined, {
    onError: () =>
      toast.add({
        title: "Failed to remove avatar.",
        description: "Something went wrong, please try again later.",
        color: "error",
        icon: AppIcons.error,
      }),
    onSuccess: () =>
      toast.add({
        title: "Avatar removed.",
        description: "Your avatar was removed successfully",
        color: "success",
      }),
  });
}

const avatarDropdownItems = computed(() => [
  {
    label: "Upload Photo",
    icon: "camera" as const,
    action: () => fileInputRef.value?.click(),
  },
  {
    label: "Remove Current Photo",
    icon: "trash" as const,
    action: removeAvatar,
    disabled: !hasAvatar.value,
  },
]);
</script>

<template>
  <div class="flex items-center justify-between gap-4">
    <div class="flex items-center gap-3">
      <div class="flex flex-col">
        <Label>Avatar</Label>
        <span class="text-muted-foreground text-sm">Your avatar is visible to other users</span>
      </div>
    </div>
    <ResponsiveDropdown :items="avatarDropdownItems" title="Avatar" align="end">
      <template #trigger>
        <UButton
          color="neutral"
          :label="hasAvatar ? 'Update avatar' : 'Upload avatar'"
          variant="outline"
          type="button"
        />
      </template>
    </ResponsiveDropdown>

    <!-- Hidden file input for avatar upload -->
    <input
      ref="fileInputRef"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      class="hidden"
      @change="onFileSelected"
    />
  </div>
</template>

<style scoped></style>
