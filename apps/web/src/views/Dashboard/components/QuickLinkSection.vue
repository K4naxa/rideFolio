<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";

import { useModalStore } from "@/stores/modal";
import { useQuicklinks } from "@/lib/queries/quicklinks/quicklink-queries";

import { ref, useTemplateRef } from "vue";
import { useQuicklinkDelete } from "@/lib/queries/quicklinks/quicklink-mutation";
import { getFaviconUrl } from "@/lib/utils";
import { ExternalLinkIcon } from "@lucide/vue";
import FetchError from "@/components/ui/FetchError.vue";
import { Spinner } from "@/components/ui/spinner";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useScrollShadow } from "@nuxt/ui/composables";

const isEditing = ref(false);

const { data: links, isPending: isLoading, isError, isFetching, refetch } = useQuicklinks();
const { mutateAsync: deleteQuicklink } = useQuicklinkDelete();

const modalStore = useModalStore();

function handleNewQuickLink() {
  modalStore.onOpen("quicklink");
}

async function handleDeleteQuicklink(id: string) {
  await deleteQuicklink(id);
}

const wrapperEl = useTemplateRef("wrapper");
const { style } = useScrollShadow(wrapperEl);
</script>

<template>
  <AppCard class="flex h-64 min-h-0 flex-col overflow-hidden rounded-2xl p-4 gap-3">
    <!--    <header class="mb-1 flex items-center justify-between gap-2">-->
    <!--      <h2 class="mb-1 flex items-center gap-2">-->
    <!--        <LogTypeIcon type="notes" icon="link" />-->
    <!--        Quick links-->
    <!--      </h2>-->
    <!--    </header>-->

    <header class="flex shrink-0 justify-between gap-3 items-baseline">
      <h3>Quick links</h3>
      <UButton
        square
        :icon="AppIcons.plus"
        @click="handleNewQuickLink"
        variant="ghost"
        size="sm"
        color="primary"
      />
    </header>

    <!-- Content -->
    <!-- Loader -->
    <template v-if="isLoading">
      <Spinner />
    </template>

    <!-- Error -->
    <FetchError
      v-else-if="isError"
      title="Failed to load quick links"
      :refetch
      :isFetching
      class="border-0"
    />

    <div
      v-else
      ref="wrapper"
      class="scrollbar-thin relative flex min-h-0 flex-1 flex-col -mx-1 overflow-y-auto scrollbar-gutter-stable"
      :style="style"
    >
      <ul class="scrollbar-macos relative flex flex-col gap-1">
        <TransitionGroup name="list">
          <!-- Quicklinks -->
          <a
            v-for="link in links"
            :key="link.url"
            :href="link.url"
            target="_blank"
            class="hover:bg-popover-hover! group flex items-center justify-between gap-2.5 rounded p-1"
          >
            <div class="flex items-center gap-2 text-base font-medium">
              <img
                v-if="link.url"
                :src="getFaviconUrl(link.url)"
                :alt="'favicon for ' + link.name"
                class="size-5 rounded object-cover"
              />
              <span class="flex items-center gap-4 text-start">
                <span> {{ link.name }}</span>
                <span
                  class="text-muted-foreground text-xs font-normal group-hover:opacity-100 md:opacity-0"
                >
                  {{ link.description }}
                </span>
              </span>
            </div>

            <button
              size="icon-sm"
              class="text-muted-foreground hover:text-destructive group-hover:flex hover:cursor-pointer md:hidden"
              @click.prevent="handleDeleteQuicklink(link.id)"
            >
              <Icon name="trash" class="size-4" />
            </button>
            <ExternalLinkIcon
              v-if="!isEditing"
              class="text-muted-foreground/70 hidden size-4 shrink-0 group-hover:hidden md:inline"
            />
          </a>

          <div
            v-if="!isEditing"
            class="text-muted-foreground hover:text-foreground flex cursor-pointer list-none items-center gap-3 px-3 py-2.5 transition-colors duration-100"
            @click="handleNewQuickLink"
          >
            <Icon name="plus" class="size-4" />
            <span class="">Add new link</span>
          </div>
        </TransitionGroup>
      </ul>
    </div>
  </AppCard>
</template>
