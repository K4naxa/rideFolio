<script setup lang="ts">
import { useFeedbackQueryAll } from "@/lib/queries/feedback/feedback-queries.ts";
import SectionHeader from "@/components/ui/SectionHeader.vue";
import FetchError from "@/components/ui/FetchError.vue";
import Spinner from "../../../components/ui/spinner/Spinner.vue";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";

const { data: feedbacks, isLoading, refetch, isFetching, isError } = useFeedbackQueryAll();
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
      </li>
    </ul>
  </main>
</template>

<style scoped></style>
