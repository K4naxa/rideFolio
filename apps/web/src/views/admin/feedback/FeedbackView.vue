<script setup lang="ts">
import { useFeedbackQueryAll } from "@/lib/queries/feedback/feedback-queries.ts";
import SectionHeader from "@/components/ui/SectionHeader.vue";
import FetchError from "@/components/ui/FetchError.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import ImageLightbox from "@/modals/ImageLightbox.vue";
import { Button } from "@/components/ui/button";
import { useFeedbackDelete } from "@/lib/queries/feedback/feedback-mutations.ts";
import Icon from "@/components/icons/Icon.vue";
import Image from "@/components/files/images/Image.vue";
import FileVideoTile from "@/components/files/FileVideoTile.vue";
import FileAudioPlayer from "@/components/files/FileAudioPlayer.vue";
import FilePdfItem from "@/components/files/FilePdfItem.vue";
import FileGenericItem from "@/components/files/FileGenericItem.vue";
import type { Feedback, FeedbackStatus, FileAttachment } from "@repo/validation";

const { data: feedbacks, isLoading, refetch, isFetching, isError } = useFeedbackQueryAll();
const { mutateAsync: deleteFeedback } = useFeedbackDelete();

const statusConfig: Record<FeedbackStatus, { label: string; class: string }> = {
  PENDING: { label: "Pending", class: "bg-warning/15 text-warning" },
  REVIEWED: { label: "Reviewed", class: "bg-primary/15 text-primary" },
  RESOLVED: { label: "Resolved", class: "bg-success/15 text-success" },
  CLOSED: { label: "Closed", class: "bg-muted text-muted-foreground" },
};

function formatDate(date: string | Date) {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffH = Math.floor(diffMs / (1000 * 60 * 60));

  if (diffH < 1) return "Just now";
  if (diffH < 24) return `${diffH}h ago`;
  if (diffH < 48) return "Yesterday";

  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

function imageFiles(files?: FileAttachment[]) {
  return files?.filter((f) => f.fileType === "IMAGE") ?? [];
}

function videoFiles(files?: FileAttachment[]) {
  return files?.filter((f) => f.fileType === "VIDEO") ?? [];
}

function audioFiles(files?: FileAttachment[]) {
  return files?.filter((f) => f.fileType === "AUDIO") ?? [];
}

function pdfFiles(files?: FileAttachment[]) {
  return files?.filter((f) => f.fileType === "PDF") ?? [];
}

function otherFiles(files?: FileAttachment[]) {
  return files?.filter((f) => f.fileType === "OTHER") ?? [];
}
</script>

<template>
  <main>
    <SectionHeader class="mb-4">Feedback</SectionHeader>

    <div v-if="isLoading" class="grid h-32 place-items-center">
      <Spinner class="text-muted-foreground size-8" />
    </div>

    <FetchError v-else-if="isError" title="Failed to load feedback" :refetch :isFetching />

    <Empty v-else-if="!feedbacks?.length" class="card">
      <EmptyHeader>
        <EmptyTitle>No Feedback</EmptyTitle>
        <EmptyDescription>Lets hope nothing is broken x.x</EmptyDescription>
      </EmptyHeader>
    </Empty>

    <ul v-else class="flex flex-col gap-3">
      <li v-for="feedback in feedbacks" :key="feedback.id" class="card overflow-hidden">
        <!-- Header: status + date -->
        <div class="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
          <span
            :class="[
              'rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
              statusConfig[feedback.status].class,
            ]"
          >
            {{ statusConfig[feedback.status].label }}
          </span>
          <span class="text-xs text-muted-foreground">{{ formatDate(feedback.createdAt) }}</span>
        </div>

        <!-- Message -->
        <p class="whitespace-pre-wrap px-4 py-2 text-sm leading-relaxed">{{ feedback.message }}</p>

        <!-- Attachments -->
        <div
          v-if="feedback.files?.length"
          class="flex flex-col gap-2 px-4 pb-3"
        >
          <!-- Image + Video grid -->
          <div
            v-if="imageFiles(feedback.files).length || videoFiles(feedback.files).length"
            class="grid grid-cols-4 gap-1.5 sm:grid-cols-5 md:grid-cols-6"
          >
            <ImageLightbox
              v-for="file in imageFiles(feedback.files)"
              :key="file.originalName"
              :src="file.original.url"
              :blurhash="file.blurHash"
              :alt="file.originalName"
              :width="file.original.width"
              :height="file.original.height"
              class="group relative aspect-square overflow-hidden rounded-lg border bg-muted"
            >
              <Image
                :blurHash="file.blurHash"
                :src="file.thumbnail.url"
                :alt="file.originalName"
                class="size-full cursor-zoom-in object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </ImageLightbox>

            <FileVideoTile
              v-for="file in videoFiles(feedback.files)"
              :key="file.originalName"
              :src="file.url"
              :name="file.originalName"
            />
          </div>

          <!-- Audio files -->
          <FileAudioPlayer
            v-for="file in audioFiles(feedback.files)"
            :key="file.originalName"
            :src="file.url"
            :name="file.originalName"
          />

          <!-- PDF files -->
          <FilePdfItem
            v-for="file in pdfFiles(feedback.files)"
            :key="file.originalName"
            :src="file.url"
            :name="file.originalName"
          />

          <!-- Other files -->
          <FileGenericItem
            v-for="file in otherFiles(feedback.files)"
            :key="file.originalName"
            :src="file.url"
            :name="file.originalName"
          />
        </div>

        <!-- Footer: actions -->
        <div class="flex items-center justify-end border-t px-4 py-2.5">
          <Button variant="ghost" size="sm" class="text-destructive hover:bg-destructive/10 hover:text-destructive" @click="deleteFeedback(feedback.id)">
            <Icon name="trash" class="size-3.5" />
            <span class="ml-1.5 text-xs">Delete</span>
          </Button>
        </div>
      </li>
    </ul>
  </main>
</template>