<script setup lang="ts">
/**
 * /admin/feedback — bug reports and ideas, triaged as a queue.
 *
 * Desktop: a split view across the whole admin canvas, the list on the left and
 * the open report (child route) on the right. Phones: the list is the page, and
 * opening a report replaces it. Filters live here, so they survive the trip
 * into a report and back.
 */
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import { FEEDBACK_STATUSES, type FeedbackStatus } from "@repo/validation";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import FetchError from "@/components/ui/FetchError.vue";
import { FEEDBACK_STATUS } from "../lib/feedbackStatus.ts";
import FeedbackListRow from "../components/FeedbackListRow.vue";
import { useAdminFeedback } from "../queries/admin-feedback-queries.ts";

const isMobile = useIsMobile();
const route = useRoute();

const selectedId = computed(() => route.params.feedbackId as string | undefined);

const { data, isPending, isError, isFetching, refetch } = useAdminFeedback();
const feedback = computed(() => data.value ?? []);

const search = ref("");
const status = ref<FeedbackStatus | "ALL">("ALL");
const sort = ref<"newest" | "oldest">("newest");

const tabs = computed(() =>
  (["ALL", ...FEEDBACK_STATUSES] as const).map((value) => ({
    value,
    label: value === "ALL" ? "All" : FEEDBACK_STATUS[value].label,
    badge: value === "ALL" ? feedback.value.length : feedback.value.filter((f) => f.status === value).length,
  })),
);

const sortItems = [
  { label: "Newest first", value: "newest" },
  { label: "Oldest first", value: "oldest" },
];

// The API sends newest first, so oldest first is the same list reversed.
const list = computed(() => {
  const q = search.value.trim().toLowerCase();
  const out = feedback.value.filter(
    (f) =>
      (status.value === "ALL" || f.status === status.value) &&
      (!q || `${f.message} ${f.user.name} ${f.user.email}`.toLowerCase().includes(q)),
  );
  return sort.value === "oldest" ? out.reverse() : out;
});

const countLabel = computed(() => {
  const noun = list.value.length === 1 ? "report" : "reports";
  return `${list.value.length} ${noun} · ${sort.value === "newest" ? "newest first" : "oldest first"}`;
});
</script>

<template>
  <RouterView v-if="isMobile && selectedId" />

  <div v-else class="flex min-h-0 flex-1">
    <section
      aria-label="Feedback"
      :class="
        isMobile
          ? 'flex min-w-0 flex-1 flex-col'
          : 'flex w-[30rem] shrink-0 flex-col border-r border-default 2xl:w-[32rem]'
      "
    >
      <div class="flex flex-col gap-3 border-b border-default p-4">
        <UInput
          v-model="search"
          size="lg"
          :leading-icon="AppIcons.search"
          placeholder="Search message, name or email"
          aria-label="Search feedback"
          class="w-full"
        >
          <template v-if="search" #trailing>
            <UButton
              variant="link"
              color="neutral"
              size="sm"
              :icon="AppIcons.close"
              aria-label="Clear search"
              @click="search = ''"
            />
          </template>
        </UInput>
        <!-- Five tabs with counts can outgrow a phone; the list then scrolls inside its own frame. -->
        <UTabs
          v-model="status"
          :items="tabs"
          :content="false"
          color="neutral"
          size="sm"
          aria-label="Status"
          class="w-full"
          :ui="{
            list: 'bg-elevated overflow-x-auto overscroll-x-contain [scrollbar-width:none]',
            indicator: 'bg-default shadow-xs ring ring-default',
            trigger: 'shrink-0 data-[state=active]:text-highlighted',
            trailingBadge: 'tabular-nums',
          }"
        />
        <USelect
          v-model="sort"
          :items="sortItems"
          size="lg"
          :leading-icon="AppIcons.sort"
          aria-label="Sort"
          class="w-full"
        />
      </div>

      <div :class="!isMobile && 'scrollbar-thin min-h-0 flex-1 overflow-y-auto'">
        <!-- First load: skeleton rows shaped like the real ones. -->
        <div v-if="isPending" aria-busy="true">
          <div v-for="i in 8" :key="i" class="row-divider-inset flex items-start gap-3 px-4 py-3.5">
            <USkeleton class="size-9 rounded-lg" />
            <div class="flex flex-1 flex-col gap-2">
              <USkeleton class="h-3.5 w-32" />
              <USkeleton class="h-3 w-full" />
            </div>
            <USkeleton class="h-5 w-16 rounded-full" />
          </div>
          <span class="sr-only">Loading feedback</span>
        </div>

        <FetchError
          v-else-if="isError"
          title="Couldn't load feedback"
          message="The reports didn't load. Try again in a moment."
          :refetch="refetch"
          :is-fetching="isFetching"
          class="m-4"
        />

        <template v-else>
          <FeedbackListRow v-for="f in list" :key="f.id" :item="f" :selected="f.id === selectedId" />
        </template>

        <UEmpty
          v-if="data && !list.length"
          :icon="AppIcons.feedback"
          :title="search ? 'No feedback matches' : 'Nothing here'"
          :description="search ? 'Try another word, or clear the search.' : 'No reports have this status.'"
          class="py-12"
        />
      </div>

      <div v-if="!isMobile" class="border-t border-default px-4 py-2.5 text-sm text-muted tabular-nums">
        {{ countLabel }}
      </div>
    </section>

    <section v-if="!isMobile" aria-label="Feedback details" class="surface-2 flex min-w-0 flex-1 flex-col">
      <RouterView v-if="selectedId" />
      <UEmpty
        v-else
        :icon="AppIcons.feedback"
        title="No report open"
        description="Pick a report from the list to read it."
        class="m-auto"
      />
    </section>
  </div>
</template>
