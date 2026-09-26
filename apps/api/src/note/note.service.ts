import { Injectable } from "@nestjs/common";
import { AppNotFoundException } from "src/exceptions";
import { NoteView, NoteInput } from "@repo/validation";
import { UserSession } from "@thallesp/nestjs-better-auth";
import type { Note } from "prisma/generated/client";
import { PrismaService } from "src/prisma/prisma.service";
import { AuthValidationService } from "src/utils/authValidation.service";
import { VehicleAccessPrisma } from "../auth/vehicle-access.prisma";

@Injectable()
export class NoteService {
  constructor(
    private readonly validation: AuthValidationService,
    private prisma: PrismaService,
  ) {}

  async createNote(userSession: UserSession, data: NoteInput): Promise<NoteView> {
    await this.validation.canCreateRecord(userSession.user.id, data.vehicleId, "Note");

    const newNote = await this.prisma.note.create({
      data: {
        ...data,
        createdById: userSession.user.id,
      },
    });

    return this.toNoteFormat(newNote);
  }

  async updateNote(userSession: UserSession, noteId: string, data: NoteInput): Promise<NoteView> {
    // A note can't be moved to another vehicle: the access filter below only covers the note's
    // current vehicle, so honouring vehicleId would let a user write onto any vehicle by id.
    const { vehicleId: _vehicleId, ...noteData } = data;

    const updatedNote = await this.prisma.note.update({
      where: {
        id: noteId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
      data: noteData,
    });
    return this.toNoteFormat(updatedNote);
  }

  async notePinnedToggle(userSession: UserSession, noteId: string, pinned: boolean): Promise<NoteView> {
    const updatedNote = await this.prisma.note.update({
      where: {
        id: noteId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
      data: { pinned },
    });

    if (!updatedNote) throw new AppNotFoundException();

    return this.toNoteFormat(updatedNote);
  }

  async deleteNote(userSession: UserSession, noteId: string) {
    await this.prisma.note.delete({
      where: {
        id: noteId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
    });
  }

  async getNotes(userId: string): Promise<NoteView[]> {
    const notes = await this.prisma.note.findMany({
      where: {
        ...VehicleAccessPrisma.nestedForUser(userId),
      },
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    });

    return notes.map((note) => this.toNoteFormat(note));
  }

  // Format note to a Note type expected by frontend
  private toNoteFormat(note: Note): NoteView {
    return {
      id: note.id,
      title: note.title ?? "",
      content: note.content ?? "",
      pinned: note.pinned ?? false,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
      vehicleId: note.vehicleId,
    };
  }
}
