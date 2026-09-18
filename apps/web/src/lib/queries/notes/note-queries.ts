import { queryOptions, useQuery } from "@tanstack/vue-query";
import { computed, type MaybeRef, unref } from "vue";
import type { NoteView } from "@repo/validation";
import { fetchApi } from "@/lib/api";
import { queryKeys } from "@/lib/queries/queryKeys";
import { handleEmpty } from "@/lib/queries/util";

const notesQuery = queryOptions({
  queryKey: queryKeys.notes.all,
  queryFn: () => fetchApi<NoteView[]>("/notes"),
  staleTime: 1000 * 60 * 10,
});

export const useNotes = () => useQuery(notesQuery);

export const useNotesByVehicleId = (vehicleId: MaybeRef<string | undefined>) => {
  return useQuery({
    ...notesQuery,
    select: computed(() => {
      const id = unref(vehicleId);
      return (notes: NoteView[]) => notes.filter((note) => note.vehicleId === id);
    }),
  });
};

export const useNote = (noteId: MaybeRef<string | undefined>) => {
  return useQuery({
    ...notesQuery,
    select: computed(() => {
      const id = unref(noteId);
      return (notes: NoteView[]) => notes.find((note) => note.id === id);
    }),
  });
};
