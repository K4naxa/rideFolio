<script setup lang="ts">
/**
 * /admin/feedback/:feedbackId — one report and the triage bar. Desktop renders
 * it as the right pane of AdminFeedbackView; phones render it as a page under
 * the admin header, which carries the back button.
 *
 * Acting on a report keeps it open: the view never moves to another report on
 * its own, the admin picks the next one from the list.
 */
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useToast } from "@nuxt/ui/composables";
import type { AdminFeedback, FeedbackStatus } from "@repo/validation";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { formatDateTime } from "@/lib/utils/date.ts";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import { FEEDBACK_STATUS } from "../lib/feedbackStatus.ts";
import FeedbackStatusBadge from "../components/FeedbackStatusBadge.vue";
import FeedbackAttachments from "../components/FeedbackAttachments.vue";
import FeedbackManageMenu from "../components/FeedbackManageMenu.vue";
import { useAdminFeedback, useAdminFeedbackDelete, useAdminFeedbackStatus } from "../queries/admin-feedback-queries.ts";

const route = useRoute();
const router = useRouter();
const toast = useToast();
const isMobile = useIsMobile();

const { data, isPending } = useAdminFeedback();
const setStatus = useAdminFeedbackStatus();
const deleteFeedback = useAdminFeedbackDelete();

const feedbackId = computed(() => String(route.params.feedbackId));
// Looked up in the whole set, not the filtered list: a report stays open after it leaves the current tab.
const item = computed(() => data.value?.find((f) => f.id === feedbackId.value));
const actions = computed(() => (item.value ? FEEDBACK_STATUS[item.value.status] : undefined));

function firstName(f: AdminFeedback) {
  return f.user.name.split(" ")[0];
}

/*
  What the last action did, with its undo, shown in the triage bar rather than a
  toast, which would sit over the buttons. Opening another report drops it.
*/
const lastAction = ref<{ text: string; on: string; undo: () => void }>();
const showLastAction = computed(() => lastAction.value?.on === feedbackId.value);

function act(to: FeedbackStatus) {
  const current = item.value;
  if (!current) return;
  const from = current.status;

  setStatus.mutate({ id: current.id, status: to });
  lastAction.value = {
    text: `${firstName(current)}'s feedback ${FEEDBACK_STATUS[to].verb}`,
    on: current.id,
    undo: () => {
      setStatus.mutate({ id: current.id, status: from });
      lastAction.value = undefined;
    },
  };
}

// Back to the list once it's gone; the admin picks what to open next.
async function remove() {
  const current = item.value;
  if (!current) return;
  try {
    await deleteFeedback.mutateAsync(current.id);
  } catch {
    toast.add({ title: "Couldn't delete the report", description: "Try again in a moment.", color: "error" });
    return;
  }
  toast.add({ title: `${firstName(current)}'s feedback deleted`, color: "success" });
  void router.replace({ name: "admin-feedback" });
}

// Phones: the ⋯ menu goes in the admin header (AdminMobileHeader).
const headerActions = ref<HTMLElement | null>(null);
onMounted(() => (headerActions.value = document.getElementById("admin-header-actions")));

// A new report starts at its top, and keyboard users land on what they opened.
const pane = useTemplateRef("pane");
watch(feedbackId, async () => {
  await nextTick();
  pane.value?.scrollTo({ top: 0 });
  if (!isMobile.value) pane.value?.focus({ preventScroll: true });
});
</script>

<template>
  <div v-if="item" class="flex min-h-0 flex-1 flex-col">
    <Teleport v-if="isMobile && headerActions" :to="headerActions">
      <FeedbackManageMenu :item="item" @delete="remove" />
    </Teleport>

    <div
      ref="pane"
      :tabindex="isMobile ? undefined : -1"
      :class="isMobile ? 'flex-1 px-4 pt-5 pb-8' : 'scrollbar-thin flex-1 overflow-y-auto px-8 pt-7 pb-10 outline-none'"
    >
      <article class="flex flex-col gap-6">
        <header class="flex items-center gap-3">
          <UserAvatar :name="item.user.name" :image="item.user.image" class="size-10 rounded-lg" />
          <div class="flex min-w-0 flex-1 flex-col">
            <span class="truncate font-medium text-highlighted">{{ item.user.name }}</span>
            <span class="truncate text-sm text-muted">
              <span class="max-sm:hidden">{{ item.user.email }} · </span>{{ formatDateTime(item.createdAt) }}
            </span>
          </div>
          <FeedbackStatusBadge :status="item.status" />
          <FeedbackManageMenu v-if="!isMobile" :item="item" @delete="remove" />
        </header>

        <p class="text-base/7 whitespace-pre-wrap text-highlighted sm:text-lg/8">{{ item.message }}</p>

        <section v-if="item.files?.length" class="flex flex-col gap-3" aria-label="Attachments">
          <AppSectionHeader title="Attachments" :count="item.files.length" variant="caption" />
          <FeedbackAttachments :files="item.files" />
        </section>
      </article>
    </div>

    <!-- The triage bar. The primary action is the next step in the workflow. -->
    <div
      v-if="actions"
      :class="
        isMobile
          ? 'surface-0 sticky bottom-0 z-10 flex flex-col gap-2 border-t border-default px-4 pt-3 pb-[calc(0.75rem+var(--safe-area-bottom,0px))]'
          : 'flex shrink-0 items-center gap-2 border-t border-default px-8 py-3'
      "
    >
      <div
        aria-live="polite"
        :class="isMobile ? 'flex min-h-8 items-center justify-center empty:hidden' : 'flex min-w-0 flex-1 items-center'"
      >
        <p v-if="showLastAction && lastAction" class="flex min-w-0 items-center gap-2 text-sm text-default">
          <UIcon :name="AppIcons.check" class="size-4 shrink-0 text-success" />
          <span class="truncate">{{ lastAction.text }}</span>
          <UButton
            label="Undo"
            variant="link"
            color="neutral"
            size="sm"
            class="shrink-0 px-1 font-semibold text-highlighted underline underline-offset-2"
            @click="lastAction.undo()"
          />
        </p>
      </div>
      <div v-if="actions.secondary.length" :class="isMobile ? 'grid grid-cols-2 gap-2' : 'flex gap-2'">
        <UButton
          v-for="action in actions.secondary"
          :key="action.to"
          :label="action.label"
          :size="isMobile ? 'xl' : 'lg'"
          :class="isMobile && 'justify-center'"
          @click="act(action.to)"
        />
      </div>
      <UButton
        :label="actions.primary.label"
        color="primary"
        variant="solid"
        :size="isMobile ? 'xl' : 'lg'"
        :block="isMobile"
        @click="act(actions.primary.to)"
      />
    </div>
  </div>

  <div v-else-if="isPending" class="flex flex-col gap-6 px-4 pt-5 lg:px-8 lg:pt-7" aria-busy="true">
    <div class="flex items-center gap-3">
      <USkeleton class="size-10 rounded-lg" />
      <div class="flex flex-1 flex-col gap-2">
        <USkeleton class="h-4 w-40" />
        <USkeleton class="h-3 w-64" />
      </div>
    </div>
    <USkeleton class="h-4 w-full" />
    <USkeleton class="h-4 w-5/6" />
    <USkeleton class="h-4 w-2/3" />
    <span class="sr-only">Loading feedback</span>
  </div>

  <UEmpty
    v-else
    :icon="AppIcons.feedback"
    title="Feedback not found"
    description="This report was deleted or never existed."
    :actions="[{ label: 'Back to feedback', color: 'neutral', variant: 'subtle', to: { name: 'admin-feedback' } }]"
    class="m-auto"
  />
</template>
