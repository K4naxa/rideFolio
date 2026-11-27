<script setup lang="ts">
import { useRouter } from "vue-router";
import { useQuicklinks } from "@/lib/queries/quicklinks/quicklink-queries";

import { ref } from "vue";
import { useQuicklinkDelete } from "@/lib/queries/quicklinks/quicklink-mutation";
import FetchError from "@/components/ui/FetchError.vue";
import { Spinner } from "@/components/ui/spinner";
import { AppIcons } from "@/assets/AppIcons.ts";
import QuickLinkTile from "./QuickLinkTile.vue";

const isEditing = ref(false);

const { data: links, isPending: isLoading, isError, isFetching, refetch } = useQuicklinks();
const { mutateAsync: deleteQuicklink } = useQuicklinkDelete();

const router = useRouter();

function handleNewQuickLink() {
  void router.push({ name: "QuickLinkNew" });
}

async function handleDeleteQuicklink(id: string) {
  await deleteQuicklink(id);
}
</script>

<template>
  <section class="flex flex-col gap-3">
    <AppSectionHeader title="Quick links">
      <template #actions>
        <!-- One button in both modes: toggling `v-if` siblings here reflows the header. -->
        <UButton
          square
          :icon="isEditing ? undefined : AppIcons.edit"
          :label="isEditing ? 'Done' : undefined"
          :variant="isEditing ? 'subtle' : 'ghost'"
          :color="isEditing ? 'neutral' : 'info'"
          size="sm"
          :aria-label="isEditing ? undefined : 'Edit quick links'"
          @click="isEditing = !isEditing"
        />
      </template>
    </AppSectionHeader>
    <div>
      <!-- Content -->
      <!-- Loader -->
      <template v-if="isLoading">
        <Spinner />
      </template>

      <!-- Error -->
      <FetchError v-else-if="isError" title="Failed to load quick links" :refetch :isFetching class="border-0" />

      <div v-else class="grid grid-cols-4 lg:flex flex-wrap gap-2 lg:justify-start">
        <TransitionGroup name="list">
          <!-- Quicklinks -->
          <div v-for="link in links" :key="link.id">
            <QuickLinkTile :link="link" :editing="isEditing" @delete="handleDeleteQuicklink(link.id)" />
          </div>

          <!--
          Stays mounted while editing: dropping a tile from a 4-column grid can drop a whole
          row, which shrinks the card and slides the page up under the user.
        -->
          <button
            key="add"
            type="button"
            class="border-default text-dimmed disabled:cursor-not-allowed gap hover:border-accented hover:text-default focus-visible:ring-primary/50 flex aspect-square shrink-0 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed outline-none focus-visible:ring-[3px] lg:w-28"
            @click="handleNewQuickLink"
          >
            <UIcon name="i-lucide-plus" class="size-6" /> <span class="text-sm text-inherit">Add</span>
          </button>
        </TransitionGroup>
      </div>
    </div>
  </section>
</template>
