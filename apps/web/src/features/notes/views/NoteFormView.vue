<script setup lang="ts">
import OverlayPage from "@/lib/overlay/OverlayPage.vue";
import { computed, ref, useTemplateRef } from "vue";
import { useRouter } from "vue-router";
import { useOverlay } from "@/lib/overlay/overlayRoutes.ts";
import { useNote } from "@/lib/queries/notes/note-queries";
import { noteSchema, type NoteInput, type NoteView } from "@repo/validation";
import { useRecordForm } from "@/lib/composables/useRecordForm";
import type { DropdownMenuItem, EditorToolbarItem, FormSubmitEvent } from "@nuxt/ui";
import { useNoteCreate, useNotePinToggle, useNoteUpdate } from "@/lib/queries/notes/note-mutations";
import NoteDeleteDialog from "@/features/notes/dialogs/components/NoteDeleteDialog.vue";
import NoteSaveButton from "@/features/notes/components/NoteSaveButton.vue";
import FormError from "@/components/forms/FormError.vue";
import { applyServerError } from "@/lib/api.ts";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { AppIcons } from "@/assets/AppIcons.ts";

/** The note to edit, from `/notes/:id/edit`. Absent on `/notes/new`. */
const props = defineProps<{ id?: string }>();

const { close } = useOverlay();
const router = useRouter();

const { currentVehicleId } = useCurrentVehicle();

const { data: editableNote } = useNote(computed(() => props.id));

// Queries and mutations
const { mutateAsync: createNote } = useNoteCreate();
const { mutateAsync: updateNote } = useNoteUpdate();
const { mutateAsync: togglePin } = useNotePinToggle();

const isDeleteModalOpen = ref(false);
const formRef = useTemplateRef("form");
const formError = ref<string | null>(null);

// Pinning is not part of the form: it saves straight away from the actions menu,
// so it never leaves unsaved changes behind. An update leaves `pinned` out and
// the server keeps its value.
const { formState, isNew, isDirty, markClean } = useRecordForm<NoteView, Partial<NoteInput>>({
  id: computed(() => props.id),
  record: editableNote,
  defaults: () => ({
    title: "",
    content: "",
    vehicleId: currentVehicleId.value ?? undefined,
  }),
  toFormState: (note) => ({
    title: note.title ?? undefined,
    content: note.content || undefined,
    vehicleId: note.vehicleId,
  }),
});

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

// A save keeps the note open, so writing can go on; the button shows it
// landed. What was sent becomes the clean state, and anything typed while the
// request was out stays an unsaved change.
async function onSubmit(event: FormSubmitEvent<NoteInput>) {
  const sent = { ...formState };
  formError.value = null;
  try {
    if (isNew.value) {
      const created = await createNote(event.data);
      // Later saves update the note, so the form moves to its edit URL in
      // place: clean for the move, which the leave guard would otherwise hold.
      // Skipped if the user left while it was saving.
      if (router.currentRoute.value.name === "NoteNew") {
        markClean();
        await router.replace({ name: "NoteEdit", params: { id: created.id } });
      }
    } else {
      await updateNote({ noteId: props.id!, data: event.data });
    }
  } catch (error) {
    applyServerError(error, formRef, formError);
    return;
  }
  markClean(sent);
}

async function togglePinned() {
  if (!editableNote.value) return;
  await togglePin({ noteId: editableNote.value.id, pinned: !editableNote.value.pinned });
}

const noteActions = computed<DropdownMenuItem[]>(() =>
  isNew.value || !editableNote.value
    ? []
    : [
        {
          label: editableNote.value.pinned ? "Unpin note" : "Pin note",
          icon: AppIcons.pin,
          color: editableNote.value.pinned ? "primary" : "neutral",
          onSelect: togglePinned,
        },
        {
          label: "Delete note",
          icon: AppIcons.trash,
          color: "error",
          onSelect: () => (isDeleteModalOpen.value = true),
        },
      ],
);
</script>

<template>
  <OverlayPage
    dismiss="close"
    :title="isNew ? 'New note' : 'Edit note'"
    eyebrow="Note"
    eyebrow-class="text-note bg-note/10"
    icon="notes"
    content-class="max-w-4xl pb-4 lg:max-h-50vh!"
    :actions="noteActions"
    :dirty="isDirty"
  >
    <template #submit>
      <NoteSaveButton :is-new="isNew" :dirty="isDirty" :save="async () => formRef?.submit()" />
    </template>

    <UForm
      :state="formState"
      :schema="noteSchema"
      ref="form"
      @submit="onSubmit"
      class="scrollbar-thin flex flex-col gap-2.5 overflow-y-auto lg:max-h-[80vh]"
    >
      <FormError :message="formError" />
      <UFormField name="vehicleId" required>
        <VehicleSelect
          :disabled="!isNew"
          v-model:value="formState.vehicleId"
          placeholder="Select a vehicle"
          class="rounded-full"
        />
      </UFormField>
      <UFormField name="title" required>
        <UInput
          v-model="formState.title"
          variant="none"
          placeholder="Note title"
          class="w-full"
          @keydown.enter.prevent
          :ui="{ base: 'text-xl font-medium' }"
        />
      </UFormField>

      <UFormField name="content">
        <!-- Mounted only once the note is in the form. Content set after mount goes through
             setContent, which writes TipTap's re-serialised HTML back (plain text → <p>…</p>)
             and would mark an untouched note as changed. content-type is explicit because
             a note without a body mounts with undefined, which UEditor would read as JSON. -->
        <UEditor
          v-if="isNew || editableNote"
          v-model="formState.content"
          content-type="markdown"
          v-slot="{ editor }"
          :ui="{
            base: 'px-4! min-h-60 lg:min-h-96',
          }"
          :placeholder="{
            placeholder: 'Write your note here..',
            mode: 'firstLine',
          }"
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
  </OverlayPage>

  <NoteDeleteDialog
    v-if="editableNote && !isNew"
    v-model:open="isDeleteModalOpen"
    :note="editableNote"
    @deleted="
      markClean();
      close();
    "
  />
</template>
