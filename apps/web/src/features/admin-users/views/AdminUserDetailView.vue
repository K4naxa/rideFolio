<script setup lang="ts">
/**
 * /admin/users/:userId — one user's details. Desktop renders it inside the rail
 * beside the list (AdminUsersView), filling the rail and scrolling on its own;
 * phones render it as a page under the admin header, which carries the back button.
 */
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { onKeyStroke } from "@vueuse/core";
import { AppIcons } from "@/assets/AppIcons.ts";
import { isResourceUnavailableError } from "@/lib/api.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import FetchError from "@/components/ui/FetchError.vue";
import AdminUserDetail from "../components/AdminUserDetail.vue";
import AdminUserDetailSkeleton from "../components/AdminUserDetailSkeleton.vue";
import AdminUserManageMenu from "../components/AdminUserManageMenu.vue";
import { useAdminUser } from "../queries/admin-users-queries.ts";

const route = useRoute();
const router = useRouter();
const isMobile = useIsMobile();

const userId = computed(() => String(route.params.userId));
const { data: user, isPending, isError, error, isFetching, refetch } = useAdminUser(userId);

function close() {
  void router.push({ name: "admin-users" });
}

// Desktop: Esc closes the rail, and opening a user moves focus into it so keyboard users land on what they opened.
// An Esc pressed inside the ⋯ menu or a dialog (Reka dismissable layers) only closes that.
onKeyStroke("Escape", (e) => {
  if (isMobile.value || e.defaultPrevented) return;
  if (e.target instanceof Element && e.target.closest("[data-dismissable-layer]")) return;
  close();
});
// Phones: the ⋯ menu goes in the admin header (AdminMobileHeader). Looked up once
// mounted, so outside AdminLayout (component tests) there is simply no menu.
const headerActions = ref<HTMLElement | null>(null);
onMounted(() => (headerActions.value = document.getElementById("admin-header-actions")));

const rail = useTemplateRef("rail");
watch(
  userId,
  async () => {
    await nextTick();
    rail.value?.focus({ preventScroll: true });
    rail.value?.scrollTo({ top: 0 });
  },
  { immediate: true },
);
</script>

<template>
  <div
    :class="
      isMobile ? 'flex flex-col' : 'flex h-full flex-col overflow-hidden rounded-xl border border-default surface-2'
    "
  >
    <!-- Desktop: a fixed bar, so closing stays in reach however far the details scroll. -->
    <div v-if="!isMobile" class="flex h-12 shrink-0 items-center justify-between border-b border-default pr-2 pl-5">
      <span class="mono-label">User details</span>
      <div class="flex items-center gap-1">
        <AdminUserManageMenu v-if="user" :user="user" />
        <UButton
          variant="ghost"
          color="neutral"
          :icon="AppIcons.close"
          aria-label="Close user details"
          @click="close"
        />
      </div>
    </div>
    <Teleport v-else-if="headerActions" :to="headerActions">
      <AdminUserManageMenu v-if="user" :user="user" />
    </Teleport>

    <div
      ref="rail"
      :tabindex="isMobile ? undefined : -1"
      :class="!isMobile && 'scrollbar-thin flex-1 overflow-y-auto p-5 outline-none'"
    >
      <AdminUserDetail v-if="user" :user="user" />

      <AdminUserDetailSkeleton v-else-if="isPending" />

      <UEmpty
        v-else-if="isError && isResourceUnavailableError(error)"
        :icon="AppIcons.users"
        title="User not found"
        description="This account doesn't exist or was deleted."
        :actions="[{ label: 'Back to users', color: 'neutral', variant: 'subtle', onClick: close }]"
      />

      <FetchError
        v-else
        title="Couldn't load this user"
        message="Their details didn't load. Try again in a moment."
        :refetch="refetch"
        :is-fetching="isFetching"
      />
    </div>
  </div>
</template>
