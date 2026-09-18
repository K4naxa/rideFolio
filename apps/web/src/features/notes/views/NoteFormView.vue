<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import Icon from "@/components/icons/Icon.vue";
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { useResponsiveFormNavigation } from "@/lib/composables/useResponsiveFormNavigation.ts";
import { useNote } from "@/lib/queries/notes/note-queries";
import { noteSchema, type NoteInput, type NoteView } from "@repo/validation";
import { useRecordForm } from "@/lib/composables/useRecordForm";
import type { EditorCustomHandlers, EditorToolbarItem, FormSubmitEvent } from "@nuxt/ui";
import type { Editor } from "@tiptap/vue-3";
import { ImageUpload } from "./../components/editor/EditorImageUploadExtension";
import { useNoteCreate, useNotePinToggle, useNoteUpdate } from "@/lib/queries/notes/note-mutations";
import NoteDeleteDialog from "@/features/notes/dialogs/components/NoteDeleteDialog.vue";
import { useNoteAutoSave } from "@/modals/composables/useNoteAutoSave";
import { AUTO_SAVE_STATUS } from "@/lib/composables/useAutoSave";

/** The note to edit, from `/notes/:id/edit`. Absent on `/notes/new`. */
const props = defineProps<{ id?: string }>();

const router = useRouter();
const toast = useToast();
const { goBack } = useResponsiveFormNavigation(router);

const { data: editableNote } = useNote(computed(() => props.id));

// Queries and mutations
const { mutateAsync: createNote } = useNoteCreate();
const { mutateAsync: updateNote } = useNoteUpdate();
const { mutateAsync: togglePin } = useNotePinToggle();

const isDeleteModalOpen = ref(false);

// Keep track of the last server state to determine if there are unsaved changes
const lastServerState = ref<NoteView | undefined>(editableNote.value);

const formError = ref<string | null>(null);
const { formState, isNew } = useRecordForm<NoteView, Partial<NoteInput>>({
  id: computed(() => props.id),
  record: editableNote,
  defaults: () => ({
    title: "",
    content: "",
    vehicleId: undefined,
    pinned: false,
  }),
  toFormState: (note) => ({
    title: note.title ?? undefined,
    content: note.content || undefined,
    vehicleId: note.vehicleId,
    pinned: note.pinned || false,
  }),
});

async function onSubmit(event: FormSubmitEvent<NoteInput>) {
  formError.value = null;
  try {
    if (isNew.value) lastServerState.value = await createNote(event.data);
    else {
      if (!editableNote.value?.id) {
        toast.add({
          color: "error",
          title: "Error saving note",
          description: "No note ID provided for update.",
        });
        console.log("No note ID provided for update.");
        return;
      }

      lastServerState.value = await updateNote({ noteId: editableNote.value.id, data: event.data });
    }
  } catch (error) {
    formError.value = (error as Error)?.message || "Unknown error";
  }
}

const customHandlers = {
  imageUpload: {
    canExecute: (editor: Editor) => editor.can().insertContent({ type: "imageUpload" }),
    execute: (editor: Editor) => editor.chain().focus().insertContent({ type: "imageUpload" }),
    isActive: (editor: Editor) => editor.isActive("imageUpload"),
    isDisabled: undefined,
  },
} satisfies EditorCustomHandlers;

const floatingToolbarItems: EditorToolbarItem[][] = [
  [
    {
      icon: "i-lucide-heading",
      tooltip: { text: "Headings" },
      content: {
        align: "start",
      },
      items: [
        {
          kind: "heading",
          level: 1,
          icon: "i-lucide-heading-1",
          label: "Heading 1",
        },
        {
          kind: "heading",
          level: 2,
          icon: "i-lucide-heading-2",
          label: "Heading 2",
        },
        {
          kind: "heading",
          level: 3,
          icon: "i-lucide-heading-3",
          label: "Heading 3",
        },
        {
          kind: "heading",
          level: 4,
          icon: "i-lucide-heading-4",
          label: "Heading 4",
        },
      ],
    },
  ],
  [
    {
      kind: "mark",
      mark: "bold",
      icon: "i-lucide-bold",
      tooltip: { text: "Bold" },
    },
    {
      kind: "mark",
      mark: "italic",
      icon: "i-lucide-italic",
      tooltip: { text: "Italic" },
    },
    {
      kind: "mark",
      mark: "underline",
      icon: "i-lucide-underline",
      tooltip: { text: "Underline" },
    },
    {
      kind: "mark",
      mark: "strike",
      icon: "i-lucide-strikethrough",
      tooltip: { text: "Strikethrough" },
    },
  ],
];

const suggestionMenuItems: EditorToolbarItem[][] = [
  [
    {
      icon: "i-lucide-heading",
      tooltip: { text: "Headings" },
      content: {
        align: "start",
      },
      items: [
        {
          kind: "heading",
          level: 1,
          icon: "i-lucide-heading-1",
          label: "Heading 1",
        },
        {
          kind: "heading",
          level: 2,
          icon: "i-lucide-heading-2",
          label: "Heading 2",
        },
        {
          kind: "heading",
          level: 3,
          icon: "i-lucide-heading-3",
          label: "Heading 3",
        },
        {
          kind: "heading",
          level: 4,
          icon: "i-lucide-heading-4",
          label: "Heading 4",
        },
      ],
    },
  ],
  [
    {
      icon: "i-lucide-list",
      tooltip: { text: "Lists" },
      content: {
        align: "start",
      },
      items: [
        {
          kind: "bulletList",
          label: "Bullet List",
          icon: "i-lucide-list",
        },
        {
          kind: "orderedList",
          label: "Numbered List",
          icon: "i-lucide-list-ordered",
        },
      ],
    },
  ],

  [
    // {
    //   kind: "imageUpload",
    //   icon: "i-lucide-image",
    //   disabled: true,
    //   tooltip: { text: "Image" },
    // },
    {
      kind: "blockquote",
      icon: "i-lucide-text-quote",
      tooltip: { text: "Blockquote" },
    },
    {
      kind: "codeBlock",
      icon: "i-lucide-square-code",
      tooltip: { text: "Code Block" },
    },
    {
      kind: "horizontalRule",
      icon: "i-lucide-separator-horizontal",
      tooltip: { text: "Divider" },
    },
  ],
];

const { status, flush } = useNoteAutoSave({
  noteId: () => props.id,
  note: editableNote,
  formState,
  onCreated: (note) => router.replace({ name: "notes-edit", params: { id: note.id } }),
});

const statusChip = computed(() => {
  switch (status.value) {
    case AUTO_SAVE_STATUS.Idle:
      return null;
    case AUTO_SAVE_STATUS.Pending:
    case AUTO_SAVE_STATUS.Saving:
      return { key: "saving", icon: "i-lucide-loader-circle", color: "neutral" as const, spin: true };

    case AUTO_SAVE_STATUS.Blocked:
      return {
        key: "blocked",
        icon: "i-lucide-circle-alert",
        color: "warning" as const,
      };
    case AUTO_SAVE_STATUS.Error:
      return { key: "error", label: "Retry", icon: "i-lucide-circle-alert", color: "error" as const };
    case AUTO_SAVE_STATUS.Saved:
      return { key: "saved", icon: "i-lucide-check", color: "success" as const };
  }
});
</script>

<template>
  <ResponsiveFormDialog
    :open="true"
    @close="goBack()"
    :title="isNew ? 'New note' : lastServerState?.title || 'Edit note'"
    eyebrow="Note"
    eyebrow-class="text-notes bg-notes/10"
    icon="notes"
    content-class="max-w-4xl pb-4 lg:max-h-50vh!"
    hide-footer
  >
    <template #actions>
      <div role="status" aria-live="polite" class="inline-flex relative items-center border-r pr-2" v-if="statusChip">
        <Transition name="status" mode="out-in">
          <UButton
            v-if="statusChip?.key === 'error'"
            size="xs"
            variant="soft"
            color="error"
            :icon="statusChip.icon"
            :label="statusChip.label"
            @click="flush"
          />

          <UBadge
            v-else
            :key="statusChip.key"
            size="md"
            variant="soft"
            :color="statusChip.color"
            :icon="statusChip.icon"
            :label="statusChip.label"
            :ui="{ leadingIcon: statusChip.spin ? 'animate-spin' : '' }"
          />
        </Transition>
      </div>

      <div class="flex gap-0.5 border-r pr-2" v-if="!isNew">
        <UTooltip text="Delete note">
          <UButton
            variant="ghost"
            square
            size="md"
            aria-label="Delete note"
            name="Delete note"
            @click="isDeleteModalOpen = true"
            class="hover:bg-error/20 text-muted hover:text-error!"
          >
            <Icon name="trash" class="size-4 t" />
          </UButton>
        </UTooltip>
        <UTooltip :text="formState.pinned ? 'Unpin note' : 'Pin note'">
          <UButton
            variant="ghost"
            size="md"
            square
            :color="formState.pinned ? 'primary' : 'neutral'"
            @click="
              async () => {
                if (!lastServerState) return;
                await togglePin({ noteId: lastServerState.id, pinned: !lastServerState.pinned }).then((updatedNote) => {
                  lastServerState = updatedNote;
                  formState.pinned = updatedNote.pinned;
                });
              }
            "
          >
            <Icon name="pin" :class="['size-4', formState.pinned && 'stroke-primary']" />
          </UButton>
        </UTooltip>
      </div>
    </template>

    <UForm
      :state="formState"
      :schema="noteSchema"
      @submit="onSubmit"
      ref="form"
      class="gap-2.5 flex flex-col overflow-y-auto lg:max-h-[80vh] scrollbar-thin"
    >
      <UFormField name="vehicleId" required>
        <VehicleSelect v-model:value="formState.vehicleId" placeholder="Select a vehicle" class="rounded-full" />
      </UFormField>
      <UFormField name="title" required>
        <UInput
          v-model="formState.title"
          variant="none"
          placeholder="Note title"
          class="w-full"
          :ui="{ base: 'text-xl font-medium' }"
        />
      </UFormField>

      <UFormField name="content">
        <UEditor
          v-model="formState.content"
          v-slot="{ editor }"
          :ui="{
            base: 'px-4! min-h-60 lg:min-h-96',
          }"
          :placeholder="{
            placeholder: 'Write your note here..',
            mode: 'firstLine',
          }"
          :extensions="[ImageUpload]"
          :handlers="customHandlers"
        >
          <UEditorToolbar :items="floatingToolbarItems" :editor="editor" layout="bubble" />
          <UEditorToolbar
            layout="floating"
            :items="suggestionMenuItems"
            :editor="editor"
            :options="{
              placement: 'top',
              offset: 8,
              flip: { padding: 8 },
              shift: { padding: 8 },
            }"
          />
        </UEditor>
      </UFormField>
    </UForm>
  </ResponsiveFormDialog>

  <NoteDeleteDialog
    v-if="editableNote && !isNew"
    v-model:open="isDeleteModalOpen"
    :note="editableNote"
    @deleted="goBack"
  />
</template>
