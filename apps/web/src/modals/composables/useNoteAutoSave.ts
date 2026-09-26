// modals/composables/useNoteAutoSave.ts
import { shallowRef, toValue, watch, type MaybeRefOrGetter } from "vue";
import { noteSchema, type NoteView, type NoteInput } from "@repo/validation";
import { useNoteCreate, useNoteUpdate } from "@/lib/queries/notes/note-mutations";
import { useAutoSave } from "@/lib/composables/useAutoSave";

type NoteSnapshot = { title: string; content: string; vehicleId: string | undefined };

const toSnapshot = (s: {
  title?: string | null;
  content?: string | null;
  vehicleId?: string | null;
}): NoteSnapshot => ({
  title: s.title ?? "",
  content: s.content ?? "",
  vehicleId: s.vehicleId ?? undefined,
});

interface UseNoteAutoSaveOptions {
  noteId: MaybeRefOrGetter<string | undefined>;
  note: MaybeRefOrGetter<NoteView | undefined>;
  formState: Partial<NoteInput>;
  onCreated: (note: NoteView) => void;
}

export function useNoteAutoSave({ noteId, note, formState, onCreated }: UseNoteAutoSaveOptions) {
  const { mutateAsync: createNote } = useNoteCreate();
  const { mutateAsync: updateNote } = useNoteUpdate();

  const createdId = shallowRef<string>();
  const baseline = shallowRef<NoteSnapshot>();

  // Seed once: from defaults for a new note, from the record once it loads.
  // Deliberately not re-seeded on refetch; see the SSE note below.
  watch(
    () => toValue(note),
    (n) => {
      if (baseline.value) return;
      if (n) baseline.value = toSnapshot({ ...n, vehicleId: n.vehicleId });
      else if (!toValue(noteId)) baseline.value = toSnapshot({});
    },
    { immediate: true },
  );

  const toInput = (s: NoteSnapshot) => ({ ...s, pinned: formState.pinned ?? false });

  return useAutoSave({
    source: () => toSnapshot(formState),
    baseline,
    canSave: (s) => noteSchema.safeParse(toInput(s)).success,
    save: async (s) => {
      const id = toValue(noteId) ?? createdId.value;
      const data = noteSchema.parse(toInput(s));
      if (id) {
        await updateNote({ noteId: id, data });
      } else {
        const created = await createNote(data);
        createdId.value = created.id;
        onCreated(created);
      }
      baseline.value = s;
    },
  });
}
