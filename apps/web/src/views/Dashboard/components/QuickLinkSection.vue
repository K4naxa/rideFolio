<script setup lang="ts">
import Tooltip from "@/components/ui/tooltip/Tooltip.vue";
import TooltipTrigger from "@/components/ui/tooltip/TooltipTrigger.vue";
import TooltipContent from "@/components/ui/tooltip/TooltipContent.vue";
import Button from "@/components/ui/button/Button.vue";
import Icon from "@/components/icons/Icon.vue";

import { useModalStore } from "@/stores/modal";
import { useQuicklinks } from "@/lib/queries/quicklinks/quicklink-queries";

import { ref } from "vue";
import { useQuicklinkDelete } from "@/lib/queries/quicklinks/quicklink-mutation";
import { getFaviconUrl } from "@/lib/utils";
import { ExternalLinkIcon } from "@lucide/vue";
import FetchError from "@/components/ui/FetchError.vue";
import LogTypeIcon from "@/components/icons/LogTypeIcon.vue";
import { Spinner } from "@/components/ui/spinner";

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
</script>

<template>
  <section class="flex max-h-96 flex-col">
    <header class="mb-1 flex items-center justify-between gap-2">
      <h2 class="mb-1 flex items-center gap-2">
        <LogTypeIcon type="notes" icon="link" />
        Quick links
      </h2>
    </header>

    <!-- Content -->
    <div class="scrollbar-macos card relative flex flex-col divide-y overflow-y-auto rounded border">
      <!-- Loader -->
      <template v-if="isLoading">
        <Spinner />
      </template>

      <!-- Error -->
      <FetchError v-else-if="isError" title="Failed to load quick links" :refetch :isFetching class="border-0" />
      <TransitionGroup v-else name="list" tag="ul">
        <!-- Quicklinks -->
        <a
          v-for="link in links"
          :key="link.url"
          :href="link.url"
          target="_blank"
          class="hover:bg-popover-hover! group flex items-center justify-between gap-2.5 p-3 py-3"
        >
          <div class="flex items-center gap-3 text-base font-medium">
            <img
              v-if="link.url"
              :src="getFaviconUrl(link.url)"
              :alt="'favicon for ' + link.name"
              class="size-5 rounded object-cover"
            />
            <span class="flex items-center gap-4 text-start">
              <span> {{ link.name }}</span>
              <span class="text-muted-foreground text-xs font-normal group-hover:opacity-100 md:opacity-0">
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
    </div>
  </section>
</template>
