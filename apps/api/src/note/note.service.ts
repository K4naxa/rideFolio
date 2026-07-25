import { Injectable } from "@nestjs/common";
import { AppNotFoundException } from "src/exceptions";
import { Note, NoteSchemaType } from "@repo/validation";
import { UserSession } from "@thallesp/nestjs-better-auth";
import type { Prisma } from "prisma/generated/client";
import { PrismaService } from "src/prisma/prisma.service";
import { AuthValidationService } from "src/utils/authValidation.service";
import { VehicleAccessPrisma } from "../auth/vehicle-access.prisma";

@Injectable()
export class NoteService {
  constructor(
    private readonly validation: AuthValidationService,
    private prisma: PrismaService,
  ) {}

  async createNote(
    userSession: UserSession,
    data: NoteSchemaType,
  ): Promise<Note> {
    await this.validation.canCreateRecord(
      userSession.user.id,
      data.vehicleId,
      "Note",
    );

    const newNote = await this.prisma.note.create({
      data: {
        ...data,
        createdById: userSession.user.id,
      },
      include: {
        vehicle: true,
      },
    });

    return this.toNoteFormat(newNote);
  }

  async updateNote(
    userSession: UserSession,
    noteId: string,
    data: NoteSchemaType,
  ): Promise<Note> {
    const updatedNote = await this.prisma.note.update({
      where: {
        id: noteId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
      data,
      include: {
        vehicle: true,
      },
    });
    return this.toNoteFormat(updatedNote);
  }

  async notePinnedToggle(
    userSession: UserSession,
    noteId: string,
    pinned: boolean,
  ): Promise<Note> {
    const updatedNote = await this.prisma.note.update({
      where: {
        id: noteId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
      data: { pinned },
      include: { vehicle: true },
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

  async getNoteById(userId: string, noteId: string): Promise<Note> {
    const note = await this.prisma.note.findUnique({
      where: {
        id: noteId,
        ...VehicleAccessPrisma.nestedForUser(userId),
      },
      include: {
        vehicle: true,
      },
    });
    if (!note) throw new AppNotFoundException();

    return this.toNoteFormat(note);
  }

  async getAccessibleNotes(userId: string): Promise<Note[]> {
    const notes = await this.prisma.note.findMany({
      where: {
        ...VehicleAccessPrisma.nestedForUser(userId),
      },
      include: {
        vehicle: true,
      },
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    });

    return notes.map((note) => this.toNoteFormat(note));
  }

  async getNotesForVehicle(
    UserSession: UserSession,
    vehicleId: string,
  ): Promise<Note[]> {
    await this.validation.hasAccessToVehicle(UserSession.user.id, vehicleId);
    const notes = await this.prisma.note.findMany({
      where: { vehicleId },
      include: { vehicle: true },
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    });
    return notes.map((note) => this.toNoteFormat(note));
  }

  // Format note to a Note type expected by frontend
  private toNoteFormat(
    note: Prisma.NoteGetPayload<{ include: { vehicle: true } }>,
  ): Note {
    return {
      id: note.id,
      title: note.title ?? "",
      content: note.content ?? "",
      pinned: note.pinned ?? false,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
      vehicle: {
        id: note.vehicle.id,
        name: note.vehicle.name,
        make: note.vehicle.make ?? "",
        model: note.vehicle.model ?? "",
        year: note.vehicle.year ?? 0,
        type: note.vehicle.type,
      },
    };
  }
}
