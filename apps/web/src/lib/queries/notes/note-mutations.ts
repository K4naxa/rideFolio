import { api } from "@/lib/api";
import type { Note, NoteInput } from "@repo/validation";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import { queryKeys } from "../queryKeys";

export function useNoteCreate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["note-create"],
    mutationFn: async (data: NoteInput) => {
      const response = await api.post<Note>("/notes", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notes.all });
    },
  });
}

export function useNoteUpdate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["note-update"],
    mutationFn: async ({ noteId, data }: { noteId: Note["id"]; data: NoteInput }) => {
      const response = await api.patch<Note>(`/notes/${noteId}`, data);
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
    mutationFn: async ({ noteId }: { noteId: Note["id"]; vehicleId?: Note["vehicle"]["id"] }) => {
      const response = await api.delete<{ success: boolean }>(`/notes/${noteId}`);
      return { ...response.data, noteId }; // Return noteId for onSuccess
    },
    onSuccess: (data) => {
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
    mutationFn: async ({ noteId, pinned }: { noteId: Note["id"]; pinned: Note["pinned"] }) => {
      const response = await api.patch<Note>(`/notes/${noteId}/pin`, {
        pinned,
      });
      return response.data;
    },
    onSuccess: (data) => {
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
