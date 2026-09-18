export type NoteView = {
  id: string;
  title: string;
  content: string | null;
  pinned: boolean;
  createdAt: Date;
  updatedAt: Date;
  vehicleId: string;
};
