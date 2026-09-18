import { queryOptions, useQuery } from "@tanstack/vue-query";
import { computed, type MaybeRef, unref } from "vue";
import type { Note } from "@repo/validation";
import { fetchApi } from "@/lib/api";
import { queryKeys } from "@/lib/queries/queryKeys";
import { handleEmpty } from "@/lib/queries/util";

const notesQuery = queryOptions({
  queryKey: queryKeys.notes.all,
  queryFn: () => fetchApi<Note[]>("/notes"),
  staleTime: 1000 * 60 * 10,
});

export const useNotes = () => useQuery(notesQuery);

export const useNotesByVehicleId = (vehicleId: MaybeRef<string | undefined>) => {
  return useQuery({
    ...notesQuery,
    select: computed(() => {
      const id = unref(vehicleId);
      return (notes: Note[]) => notes.filter((note) => note.vehicle.id === id);
    }),
  });
};

export const useNote = (noteId: MaybeRef<string | undefined>) => {
  return useQuery({
    ...notesQuery,
    select: computed(() => {
      const id = unref(noteId);
      return (notes: Note[]) => notes.find((note) => note.id === id);
    }),
  });
};
