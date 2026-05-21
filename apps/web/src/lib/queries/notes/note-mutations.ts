import { api } from "@/lib/api";
import { useNoteCacheSync } from "@/lib/queries/notes/useNoteCacheSync";
import type { Note, NoteSchemaType } from "@repo/validation";
import { useMutation } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";

export function useCreateNote() {
  const { syncNewNoteToCache } = useNoteCacheSync();
  return useMutation({
    mutationKey: ["create-note"],
    mutationFn: async (data: NoteSchemaType) => {
      const response = await api.post<Note>("/notes", data);
      return response.data;
    },
    onSuccess: (data) => {
      syncNewNoteToCache(data);
    },
  });
}

export function useUpdateNote() {
  const { syncNoteToCache } = useNoteCacheSync();
  return useMutation({
    mutationKey: ["update-note"],
    mutationFn: async ({ noteId, data }: { noteId: Note["id"]; data: NoteSchemaType }) => {
      const response = await api.patch<Note>(`/notes/${noteId}`, data);
      return response.data;
    },
    onSuccess: (data) => {
      syncNoteToCache(data);
    },
  });
}

export function useDeleteNote() {
  const { syncDeletedNoteFromCache } = useNoteCacheSync();
  const toast = useToast();
  return useMutation({
    mutationKey: ["delete-note"],
    mutationFn: async ({ noteId }: { noteId: Note["id"]; vehicleId?: Note["vehicle"]["id"] }) => {
      const response = await api.delete<{ success: boolean }>(`/notes/${noteId}`);
      return { ...response.data, noteId }; // Return noteId for onSuccess
    },
    onSuccess: (data) => {
      syncDeletedNoteFromCache(data.noteId);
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

export function useTogglePinNote() {
  const { syncNoteToCache } = useNoteCacheSync();
  const toast = useToast();
  return useMutation({
    mutationKey: ["toggle-pin-note"],
    mutationFn: async ({ noteId, pinned }: { noteId: Note["id"]; pinned: Note["pinned"] }) => {
      const response = await api.patch<Note>(`/notes/${noteId}/pin`, {
        pinned,
      });
      return response.data;
    },
    onSuccess: (data) => {
      syncNoteToCache(data);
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
