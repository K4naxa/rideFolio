<!--
  NoteFormView.vue — the note editor as a route.

  Replaces NoteModal, which lived permanently in App.vue and was addressed
  through the modal store. Being a route means the browser back button, deep
  links and the mobile page shell all come for free.

  There is no submit: NoteSection auto-saves. `hide-footer` is what tells the
  shell not to grow a Save button it would have nothing to do with.
-->
<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import NoteSection from "@/views/VehiclePage/VehicleNotes/components/NoteSection.vue";
import Button from "@/components/ui/button/Button.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import Icon from "@/components/icons/Icon.vue";
import { CheckIcon, SaveIcon } from "@lucide/vue";
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { useResponsiveFormNavigation } from "@/lib/composables/useResponsiveFormNavigation.ts";
import { useNote } from "@/lib/queries/notes/note-queries";

/** The note to edit, from `/notes/:id/edit`. Absent on `/notes/new`. */
const props = defineProps<{ id?: string }>();

const router = useRouter();
const { goBack } = useResponsiveFormNavigation(router);

const { data: editableNote } = useNote(computed(() => props.id));

const noteSectionRef = ref<InstanceType<typeof NoteSection> | null>(null);
</script>

<template>
  <ResponsiveFormDialog
    :open="true"
    @close="goBack()"
    :title="editableNote ? 'Edit note' : 'New note'"
    eyebrow="Note"
    content-class="max-w-4xl lg:min-h-96"
    hide-footer
  >
    <template #headerActions>
      <div class="grid aspect-square w-8 place-items-center rounded-sm border">
        <Spinner v-if="noteSectionRef?.saveStatus === 'saving'" class="size-4" />
        <SaveIcon
          v-else-if="noteSectionRef?.saveStatus === 'pending'"
          class="stroke-warning size-4"
        />
        <CheckIcon v-else class="stroke-success size-4" />
      </div>

      <template v-if="!noteSectionRef?.isNew">
        <Button
          variant="ghost"
          size="icon"
          :disabled="noteSectionRef?.isDeleting"
          class="stroke-muted-foreground hover:bg-destructive/20 hover:stroke-destructive"
          @click="noteSectionRef?.handleDelete()"
        >
          <Icon name="trash" class="size-4 stroke-inherit" />
        </Button>

        <Button variant="ghost" size="icon" @click="noteSectionRef?.handleTogglePin()">
          <Icon name="pin" :class="['size-4', noteSectionRef?.isPinned && 'stroke-primary']" />
        </Button>
      </template>
    </template>

    <NoteSection
      ref="noteSectionRef"
      :note="editableNote"
      @close="goBack"
      @deleted="goBack"
    />
  </ResponsiveFormDialog>
</template>
