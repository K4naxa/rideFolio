<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import Button from "@/components/ui/button/Button.vue";
import Textarea from "@/components/ui/textarea/Textarea.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import Icon from "@/components/icons/Icon.vue";
import { useModalStore } from "@/stores/modal";
import { useFeedbackCreate } from "@/lib/queries/feedback/feedback-mutations";
import { CreateFeedbackSchema, MAX_FEEDBACK_FILE_SIZE } from "@repo/validation";
import { useForm } from "vee-validate";
import { computed, ref, watch } from "vue";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import FormFilesInput from "@/components/forms/FormFilesInput.vue";

const modalStore = useModalStore();
const isModalOpen = computed(() => modalStore.isOpen && modalStore.type === "feedback");
const handleClose = () => modalStore.onClose();

const { mutateAsync: createFeedback } = useFeedbackCreate();
const toast = useToast();

const activeTab = ref<"form" | "sending" | "success">("form");

const { handleSubmit, resetForm } = useForm({
  validationSchema: CreateFeedbackSchema,
  name: "feedbackForm",
  initialValues: {
    message: "",
    files: [],
  },
});

watch(isModalOpen, (open) => {
  if (open) {
    activeTab.value = "form";
    resetForm({
      values: {
        message: "",
        files: [],
      },
    });
  }
});

const onSubmit = handleSubmit(async (formValues) => {
  activeTab.value = "sending";

  try {
    await createFeedback(formValues, {
      onError: (error) => {
        toast.add({
          title: "Error sending the feedback",
          description: error.message,
          color: "error",
          icon: AppIcons.error,
        });
      },
    });
    activeTab.value = "success";
  } catch {
    activeTab.value = "form";
  }
});
</script>

<template>
  <ResponsiveFormDialog
    :open="isModalOpen"
    @close="handleClose"
    title="Send feedback"
    description="Help us improve rideFolio"
    icon="feedback"
    content-class="max-w-lg"
    key="FeedbackModal"
  >
    <!-- Form tab -->
    <template v-if="activeTab === 'form'">
      <form class="flex flex-col gap-4" @submit.prevent="onSubmit">
        <Textarea
          name="message"
          label="Message"
          textClass="min-h-32"
          placeholder="Tell us more about your thoughts"
          :maxlength="5000"
        />

        <FormFilesInput name="files" :maxSize="MAX_FEEDBACK_FILE_SIZE" />
      </form>
    </template>

    <!-- Sending tab -->
    <template v-else-if="activeTab === 'sending'">
      <div class="flex flex-col items-center justify-center gap-4 py-12">
        <div class="bg-primary/10 flex size-16 items-center justify-center rounded-full">
          <Spinner class="text-primary size-7" />
        </div>
        <div class="text-center">
          <p class="text-foreground text-lg font-medium">Sending your feedback</p>
          <p class="text-muted-foreground mt-1 text-sm">This will only take a moment...</p>
        </div>
      </div>
    </template>

    <!-- Success tab -->
    <template v-else-if="activeTab === 'success'">
      <div class="flex flex-col items-center justify-center gap-4 py-12">
        <div class="flex size-16 items-center justify-center rounded-full bg-green-500/10">
          <Icon name="circleCheck" class="size-8 text-green-500" />
        </div>
        <div class="text-center">
          <p class="text-foreground text-lg font-medium">Thank you for your feedback</p>
          <p class="text-muted-foreground mt-1 text-sm">We appreciate you taking the time to help us improve.</p>
        </div>
      </div>
    </template>

    <template #footer>
      <Transition name="fade" mode="out-in">
        <div v-if="activeTab === 'form'" class="flex gap-2">
          <Button type="submit" class="w-full" @click="onSubmit">Send feedback</Button>
        </div>
        <div v-else-if="activeTab === 'success'">
          <Button type="button" class="w-full" variant="outline" @click="handleClose">Close</Button>
        </div>
      </Transition>
    </template>
  </ResponsiveFormDialog>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 200ms;
  inset: 0;
}

.fade-leave-active {
  position: absolute;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0%;
}
</style>
