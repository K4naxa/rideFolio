<script setup lang="ts">
/**
 * Search and plan. Desktop sorts from the table headers; phones have none, so
 * Sort is a filter in the sheet there.
 */
import { computed } from "vue";
import type { AdminUserList, AdminUserSort } from "@repo/validation";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import AppToolbar from "@/components/app/toolbar/AppToolbar.vue";
import AppToolbarFilter from "@/components/app/toolbar/AppToolbarFilter.vue";
import AppFilterOptionList from "@/components/app/toolbar/AppFilterOptionList.vue";
import type { FilterOption } from "@/components/app/toolbar/toolbarSurface.ts";

const props = defineProps<{ data?: AdminUserList }>();
const search = defineModel<string>("search", { required: true });
const plan = defineModel<string | undefined>("plan");
const sort = defineModel<AdminUserSort>("sort", { required: true });
const dir = defineModel<"asc" | "desc">("dir", { required: true });

const isMobile = useIsMobile();
const isDefaultSort = computed(() => sort.value === "lastActiveAt" && dir.value === "desc");
const activeCount = computed(() => +!!plan.value + +!isDefaultSort.value);

function reset() {
  plan.value = undefined;
  sort.value = "lastActiveAt";
  dir.value = "desc";
}

const SORTS: { id: AdminUserSort; label: string }[] = [
  { id: "lastActiveAt", label: "Last active" },
  { id: "createdAt", label: "Newest" },
  { id: "name", label: "Name" },
  { id: "vehicles", label: "Most vehicles" },
];

const planOptions = computed<FilterOption[]>(() =>
  [{ code: undefined, name: "All plans" }, ...(props.data?.plans ?? [])].map((p) => ({
    id: p.code ?? "all",
    label: p.name,
    isActive: plan.value === p.code,
    onSelect: () => (plan.value = p.code),
  })),
);
const planSummary = computed(() => props.data?.plans.find((p) => p.code === plan.value)?.name ?? "All plans");

const sortOptions = computed<FilterOption[]>(() =>
  SORTS.map((s) => ({
    id: s.id,
    label: s.label,
    isActive: sort.value === s.id,
    onSelect: () => {
      sort.value = s.id;
      dir.value = s.id === "name" ? "asc" : "desc";
    },
  })),
);
</script>

<template>
  <AppToolbar
    v-model:search="search"
    search-label="Search users by name or email"
    search-placeholder="Search name or email"
    :active-count="activeCount"
    :result-count="data?.total"
    :result-noun="{ one: 'user', other: 'users' }"
    @reset="reset"
  >
    <template #filters>
      <AppToolbarFilter
        label="Plan"
        icon="subscription"
        :summary="planSummary"
        :active="!!plan"
        width="w-40"
        panel-class="w-56 py-1 [--row-px:0.75rem]"
      >
        <template #default="{ close }">
          <AppFilterOptionList :options="planOptions" @select="close()" />
        </template>
      </AppToolbarFilter>

      <AppToolbarFilter
        v-if="isMobile"
        label="Sort"
        icon="sort"
        :summary="SORTS.find((s) => s.id === sort)?.label ?? 'Sort'"
        :active="!isDefaultSort"
        width="w-44"
        panel-class="w-56 py-1 [--row-px:0.75rem]"
      >
        <template #default="{ close }">
          <AppFilterOptionList :options="sortOptions" @select="close()" />
        </template>
      </AppToolbarFilter>
    </template>
  </AppToolbar>
</template>
