<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { refDebounced } from "@vueuse/core";
import type { AdminUserListQuery, AdminUserSort } from "@repo/validation";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import AppPageHeader from "@/components/app/AppPageHeader.vue";
import FetchError from "@/components/ui/FetchError.vue";
import AdminUsersToolbar from "../components/AdminUsersToolbar.vue";
import AdminUsersTable from "../components/AdminUsersTable.vue";
import AdminUsersMobileList from "../components/AdminUsersMobileList.vue";
import { useAdminUsers } from "../queries/admin-users-queries.ts";

const PAGE_SIZE = 25;

const isMobile = useIsMobile();
const route = useRoute();

// The open user (child route). Phones show it as a page of its own instead of the list.
const selectedId = computed(() => route.params.userId as string | undefined);

const search = ref("");
const q = refDebounced(search, 300);
const plan = ref<string>();
const sort = ref<AdminUserSort>("lastActiveAt");
const dir = ref<"asc" | "desc">("desc");
const page = ref(1);

// A new filter or sort starts from the first page.
watch([q, plan, sort, dir], () => (page.value = 1));

const params = computed<AdminUserListQuery>(() => ({
  q: q.value.trim() || undefined,
  plan: plan.value,
  sort: sort.value,
  dir: dir.value,
  page: page.value,
  pageSize: PAGE_SIZE,
}));

const { data, isPending, isError, isFetching, isPlaceholderData, refetch } = useAdminUsers(params);

const range = computed(() => {
  if (!data.value?.total) return "";
  const start = (page.value - 1) * PAGE_SIZE + 1;
  return `${start}–${start + data.value.items.length - 1} of ${data.value.total}`;
});

function clearFilters() {
  search.value = "";
  plan.value = undefined;
}
</script>

<template>
  <RouterView v-if="isMobile && selectedId" />

  <div v-else class="flex items-start gap-6">
    <div class="flex min-w-0 flex-1 flex-col gap-5">
      <!-- On phones the admin header already carries the title. -->
      <AppPageHeader v-if="!isMobile" title="Users" description="Everyone with a RideFolio account" />

      <AdminUsersToolbar
        v-model:search="search"
        v-model:plan="plan"
        v-model:sort="sort"
        v-model:dir="dir"
        :data="data"
      />

      <!-- First load: skeleton rows shaped like the real ones. -->
      <div v-if="isPending" class="overflow-hidden rounded-lg border border-default surface-2" aria-busy="true">
        <div v-for="i in 8" :key="i" class="row-divider-inset flex items-center gap-3 px-4 py-3.5">
          <USkeleton class="size-9 rounded-lg" />
          <div class="flex flex-1 flex-col gap-1.5">
            <USkeleton class="h-3.5 w-40" />
            <USkeleton class="h-3 w-56" />
          </div>
          <USkeleton class="hidden h-5 w-20 rounded-full sm:block" />
          <USkeleton class="hidden h-3.5 w-16 lg:block" />
        </div>
        <span class="sr-only">Loading users</span>
      </div>

      <FetchError
        v-else-if="isError"
        title="Couldn't load users"
        message="The user list didn't load. Try again in a moment."
        :refetch="refetch"
        :is-fetching="isFetching"
      />

      <UEmpty
        v-else-if="data && !data.items.length"
        :icon="AppIcons.users"
        title="No users match"
        description="Nobody fits this search and these filters."
        :actions="[{ label: 'Clear filters', color: 'neutral', variant: 'subtle', onClick: clearFilters }]"
      />

      <template v-else-if="data">
        <AdminUsersMobileList v-if="isMobile" :items="data.items" :stale="isPlaceholderData" />
        <AdminUsersTable
          v-else
          v-model:sort="sort"
          v-model:dir="dir"
          :items="data.items"
          :selected-id="selectedId"
          :compact="!!selectedId"
          :stale="isPlaceholderData"
        />

        <div class="flex flex-wrap items-center justify-between gap-3">
          <span class="text-sm text-muted tabular-nums" aria-live="polite">{{ range }}</span>
          <UPagination
            v-if="data.total > PAGE_SIZE"
            v-model:page="page"
            :total="data.total"
            :items-per-page="PAGE_SIZE"
            :sibling-count="1"
            show-edges
          />
        </div>
      </template>
    </div>

    <!--
      Desktop rail for the open user: sticky under the admin bar (3.5rem) with the page's
      1.5rem gap above and below, so it always fills the visible canvas and scrolls on its own.
      --app-height minus the canvas margins (2rem), the bar and both gaps.
    -->
    <aside
      v-if="selectedId"
      aria-label="User details"
      class="sticky top-20 h-[calc(var(--app-height)-8.5rem)] w-96 shrink-0 2xl:w-[26rem]"
    >
      <RouterView />
    </aside>
  </div>
</template>
