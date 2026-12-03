import { api } from "@/lib/api";
import type { NoteView, NoteInput } from "@repo/validation";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import { queryKeys } from "../queryKeys";

export function useNoteCreate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["note-create"],
    mutationFn: async (data: NoteInput) => {
      const response = await api.post<NoteView>("/notes", data);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData<NoteView[]>(queryKeys.notes.all, (old) => old && [...old, data]);
      queryClient.invalidateQueries({ queryKey: queryKeys.notes.all });
    },
  });
}

export function useNoteUpdate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["note-update"],
    mutationFn: async ({ noteId, data }: { noteId: NoteView["id"]; data: NoteInput }) => {
      const response = await api.patch<NoteView>(`/notes/${noteId}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notes.all });
    },
  });
}

export function useNoteDelete() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationKey: ["note-delete"],
    mutationFn: async ({ noteId }: { noteId: NoteView["id"]; vehicleId?: NoteView["vehicleId"] }) => {
      const response = await api.delete<{ success: boolean }>(`/notes/${noteId}`);
      return { ...response.data, noteId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notes.all });
      toast.add({
        title: "Note deleted successfully",
        color: "success",
      });
    },
    onError: (error) => {
      toast.add({
        title: "Error deleting the Note",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
      console.error("NOTE API ERROR: ", error);
    },
  });
}

export function useNotePinToggle() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationKey: ["note-pin-toggle"],
    mutationFn: async ({ noteId, pinned }: { noteId: NoteView["id"]; pinned: NoteView["pinned"] }) => {
      const response = await api.patch<NoteView>(`/notes/${noteId}/pin`, {
        pinned,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notes.all });
    },
    onError: (error) => {
      toast.add({
        title: "Error toggling pin on the Note",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
      console.error("NOTE PIN API ERROR: ", error);
    },
  });
}
