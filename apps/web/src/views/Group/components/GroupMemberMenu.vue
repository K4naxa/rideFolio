<script setup lang="ts">
import { computed } from "vue";
import type { DropdownMenuItem } from "@nuxt/ui";
import { GROUP_MEMBER_ROLES, type GroupMember, type GroupMemberRoleCode } from "@repo/validation";
import { AppIcons } from "@/assets/AppIcons.ts";
import ResponsiveDropdown from "@/components/forms/ResponsiveDropdown.vue";

/**
 * Role changes and removal for one member, as one ⋯ menu: a dropdown on desktop, a sheet
 * on phones (ResponsiveDropdown). Every layout uses this, so role rules live in one place.
 */
const props = defineProps<{
  member: GroupMember;
  /** The viewer's own role: only an owner may hand ownership on. */
  viewerRole: GroupMemberRoleCode;
}>();

const emit = defineEmits<{ changeRole: [role: GroupMemberRoleCode]; remove: [] }>();

const items = computed<DropdownMenuItem[]>(() => [
  ...Object.values(GROUP_MEMBER_ROLES)
    .filter((role) => role.code !== props.member.role)
    .filter((role) => role.code !== "OWNER" || props.viewerRole === "OWNER")
    .map((role) => ({
      label: role.code === "OWNER" ? "Transfer ownership" : `Make ${role.label.toLowerCase()}`,
      description: role.description,
      icon: AppIcons.users,
      onSelect: () => emit("changeRole", role.code as GroupMemberRoleCode),
    })),
  {
    label: "Remove from group",
    icon: AppIcons.trash,
    color: "error" as const,
    class: "text-error",
    onSelect: () => emit("remove"),
  },
]);
</script>

<template>
  <ResponsiveDropdown :title="member.user.name" :description="member.user.email" :items="items">
    <UButton
      :icon="AppIcons.dotsHorizontal"
      variant="ghost"
      color="neutral"
      size="sm"
      class="text-dimmed"
      :aria-label="`Manage ${member.user.name}`"
    />
  </ResponsiveDropdown>
</template>
