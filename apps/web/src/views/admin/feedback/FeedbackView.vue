<script setup lang="ts">
import { useFeedbackQueryAll } from "@/lib/queries/feedback/feedback-queries.ts";
import SectionHeader from "@/components/ui/SectionHeader.vue";
import FetchError from "@/components/ui/FetchError.vue";
import Spinner from "../../../components/ui/spinner/Spinner.vue";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import ImageLightbox from "@/modals/ImageLightbox.vue";
import { Button } from "@/components/ui/button";
import { useFeedbackDelete } from "@/lib/queries/feedback/feedback-mutations.ts";
import Icon from "@/components/icons/Icon.vue";
import Image from "@/components/files/images/Image.vue";

const { data: feedbacks, isLoading, refetch, isFetching, isError } = useFeedbackQueryAll();
const { mutateAsync: deleteFeedback } = useFeedbackDelete();
</script>

<template>
  <main>
    <SectionHeader class="mb-2">Feedback</SectionHeader>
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

    <ul v-else class="card divide-y overflow-auto">
      <li v-for="feedback in feedbacks" :key="feedback.id" class="cardHover px-3.5 py-3">
        <p>{{ feedback.message }}</p>
        <p class="text-muted-foreground text-xs">
          {{ feedback.createdAt }}
        </p>
        <div class="flex flex-wrap gap-2">
          <div v-for="file in feedback.files" :key="file.originalName" class="rounded border">
            <template v-if="file.fileType === 'IMAGE'">
              <ImageLightbox
                :src="file.original.url"
                :blurhash="file.blurHash"
                :alt="file.originalName"
                :width="file.original.imageWidth"
                :height="file.original.imageHeight"
                class="group bg-card relative aspect-square overflow-hidden rounded border"
              >
                <Image
                  :blurHash="file.blurHash"
                  :src="file.thumbnail.url"
                  :alt="file.originalName"
                  class="size-20 cursor-zoom-in object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </ImageLightbox>
            </template>
          </div>
        </div>

        <Button variant="destructive" class="mt-2" @click="deleteFeedback(feedback.id)">
          <Icon name="trash" class="size-4" />
        </Button>
      </li>
    </ul>
  </main>
</template>

<style scoped></style>
