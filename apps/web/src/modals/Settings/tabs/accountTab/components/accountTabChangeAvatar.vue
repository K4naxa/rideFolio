<script setup lang="ts">
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { computed, ref } from "vue";
import { useUserImageDelete, useUserImageUpdate } from "@/lib/queries/user/user-mutations.ts";
import { toast } from "vue-sonner";
import ResponsiveDropdown from "@/components/forms/ResponsiveDropdown.vue";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import Label from "../../../../../components/ui/label/Label.vue";
import Button from "../../../../../components/ui/button/Button.vue";
import { safeParse, treeifyError } from "zod";
import { profileImageSchema } from "@repo/validation";

const { currentUser } = useCurrentUser();
const hasAvatar = computed(() => !!currentUser.value?.image);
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
    toast.error(message);
    return;
  }

  await updateImage(
    { image: file },
    {
      onError: () => toast.error("Failed to update avatar. Please try again."),
      onSuccess: () => toast.success("Avatar updated successfully."),
    },
  );

  // Reset so the same file can be re-selected
  if (fileInputRef.value) fileInputRef.value.value = "";
}

function removeAvatar() {
  deleteImage(undefined, {
    onError: () => toast.error("Failed to remove avatar. Please try again."),
    onSuccess: () => toast.success("Avatar removed."),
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
      <UserAvatar :name="currentUser?.name" :image="currentUser?.image" />
      <div class="flex flex-col">
        <Label>Avatar</Label>
        <span class="text-muted-foreground text-sm">Your avatar is visible to other users</span>
      </div>
    </div>
    <ResponsiveDropdown :items="avatarDropdownItems" title="Avatar" align="end">
      <template #trigger>
        <Button variant="outline" type="button" size="sm">
          {{ hasAvatar ? "Update avatar" : "Upload avatar" }}
        </Button>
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
