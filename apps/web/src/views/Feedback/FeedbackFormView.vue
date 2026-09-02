<!--
  FeedbackFormView.vue — the feedback form as a route.

  Replaces FeedbackModal. The three-state machine (form → sending → success)
  is carried over as-is; the reset-on-open watcher is not, since a route mounts
  fresh and starts on `form` by construction.

  The mobile header action uses the `submit` slot rather than the shell's
  default button, because it has to disappear once the form has been sent while
  the desktop footer keeps showing a Close. `hideFooter` governs both surfaces
  at once, so it is the wrong lever here.
-->
<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useForm } from "vee-validate";
import { useToast } from "@nuxt/ui/composables";
import { createFeedbackSchema, MAX_FEEDBACK_FILE_SIZE } from "@repo/validation";
import { useFeedbackCreate } from "@/lib/queries/feedback/feedback-mutations";
import { useResponsiveFormNavigation } from "@/lib/composables/useResponsiveFormNavigation.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import FormFilesInput from "@/components/forms/FormFilesInput.vue";
import Button from "@/components/ui/button/Button.vue";
import Textarea from "@/components/ui/textarea/Textarea.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import Icon from "@/components/icons/Icon.vue";

const router = useRouter();
const { goBack } = useResponsiveFormNavigation(router);

const { mutateAsync: createFeedback } = useFeedbackCreate();
const toast = useToast();

const activeTab = ref<"form" | "sending" | "success">("form");

const { handleSubmit } = useForm({
  validationSchema: createFeedbackSchema,
  name: "feedbackForm",
  initialValues: {
    message: "",
    files: [],
  },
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
    :open="true"
    @close="goBack()"
    title="Send feedback"
    eyebrow="Feedback"
    description="Help us improve rideFolio"
    icon="feedback"
    content-class="max-w-lg"
  >
    <!-- Nothing left to send once it is sent; back gets you out from here. -->
    <template #submit>
      <UButton
        v-if="activeTab === 'form'"
        color="primary"
        variant="solid"
        label="Send"
        loadingAuto
        @click="onSubmit"
      />
    </template>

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
          <Spinner class="text-brand size-7" />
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
          <p class="text-muted-foreground mt-1 text-sm">
            We appreciate you taking the time to help us improve.
          </p>
        </div>
      </div>
    </template>

    <template #footer>
      <Transition name="fade" mode="out-in">
        <div v-if="activeTab === 'form'" class="flex gap-2">
          <Button type="submit" class="w-full" @click="onSubmit">Send feedback</Button>
        </div>
        <div v-else-if="activeTab === 'success'">
          <Button type="button" class="w-full" variant="outline" @click="goBack">Close</Button>
        </div>
      </Transition>
    </template>
  </ResponsiveFormDialog>
</template>
