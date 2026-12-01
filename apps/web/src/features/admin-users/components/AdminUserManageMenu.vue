<script setup lang="ts">
/**
 * The ⋯ menu for one user: a dropdown on desktop, a sheet on phones
 * (ResponsiveDropdown). Gifting and banning take input, so they open as
 * overlay forms; signing out and lifting a ban only need a yes, so they
 * confirm in a ResponsiveDialog.
 *
 * Sign-out and ban are hidden on your own account, and ban on other admins:
 * the API refuses both.
 */
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import type { DropdownMenuItem } from "@nuxt/ui";
import { useToast } from "@nuxt/ui/composables";
import type { AxiosError } from "axios";
import type { AdminUserDetail } from "@repo/validation";
import { AppIcons } from "@/assets/AppIcons.ts";
import { authClient } from "@/lib/authClient.ts";
import ResponsiveDropdown from "@/components/forms/ResponsiveDropdown.vue";
import ResponsiveDialog from "@/components/ResponsiveDialog.vue";
import { useAdminUserSignOut, useAdminUserUnban } from "../queries/admin-users-mutations.ts";

const props = defineProps<{ user: AdminUserDetail }>();

const router = useRouter();
const toast = useToast();
const session = authClient.useSession();
const isSelf = computed(() => session.value.data?.user.id === props.user.id);

// Kept after closing, so the dialog's text doesn't change while it animates out.
const confirming = ref<"sign-out" | "unban">("sign-out");
const confirmOpen = ref(false);
function ask(action: "sign-out" | "unban") {
  confirming.value = action;
  confirmOpen.value = true;
}

const items = computed<DropdownMenuItem[]>(() => [
  {
    label: "Gift a benefit",
    icon: AppIcons.gift,
    onSelect: () => router.push({ name: "admin-user-gift", params: { userId: props.user.id } }),
  },
  {
    label: "Sign out of all devices",
    icon: AppIcons.logout,
    hidden: isSelf.value,
    onSelect: () => ask("sign-out"),
  },
  props.user.banned
    ? { label: "Lift ban", icon: AppIcons.userLock, onSelect: () => ask("unban") }
    : {
        label: "Ban user",
        icon: AppIcons.ban,
        color: "error" as const,
        hidden: isSelf.value || props.user.role === "admin",
        onSelect: () => router.push({ name: "admin-user-ban", params: { userId: props.user.id } }),
      },
]);

const signOut = useAdminUserSignOut();
const unban = useAdminUserUnban();

async function confirm() {
  const action = confirming.value === "sign-out" ? signOut : unban;
  try {
    await action.mutateAsync({ userId: props.user.id });
    toast.add({
      title: confirming.value === "sign-out" ? `${props.user.name} is signed out everywhere` : "Ban lifted",
      color: "success",
    });
    confirmOpen.value = false;
  } catch (error) {
    toast.add({
      title: "That didn't work",
      description: (error as AxiosError<{ message?: string }>).response?.data?.message ?? "Try again in a moment.",
      color: "error",
    });
  }
}
</script>

<template>
  <ResponsiveDropdown :title="user.name" :description="user.email" :items="items">
    <UButton :icon="AppIcons.dotsHorizontal" variant="ghost" color="neutral" :aria-label="`Manage ${user.name}`" />
  </ResponsiveDropdown>

  <ResponsiveDialog v-model:open="confirmOpen" :title="confirming === 'unban' ? 'Lift ban' : 'Sign out of all devices'">
    <p v-if="confirming === 'unban'" class="text-sm text-muted">
      <span class="font-medium text-highlighted">{{ user.name }}</span> can sign in again straight away.
    </p>
    <p v-else class="text-sm text-muted">
      <span class="font-medium text-highlighted">{{ user.name }}</span> will be signed out on every device and has to
      sign in again. Nothing else on the account changes.
    </p>

    <template #footer>
      <UButton color="neutral" variant="outline" label="Cancel" @click="confirmOpen = false" />
      <UButton
        color="primary"
        variant="solid"
        :label="confirming === 'unban' ? 'Lift ban' : 'Sign out everywhere'"
        :loading="signOut.isPending.value || unban.isPending.value"
        @click="confirm"
      />
    </template>
  </ResponsiveDialog>
</template>
