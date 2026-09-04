import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { TimelineItem } from "@repo/validation";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { VehicleRepository } from "../vehicles/vehicleRepository";
import { UserRepository } from "src/user/user.repository.service";
import {
  TimelineTransformerService,
  type UserUnits,
} from "./timelineTransformer.service";

@Injectable()
export class TimelineService {
  constructor(
    private prisma: PrismaService,
    private vehicleRepo: VehicleRepository,
    private timelineTransformer: TimelineTransformerService,
    private userRepo: UserRepository,
  ) {}

  async getTimeline(session: UserSession): Promise<TimelineItem[]> {
    const [vehicles, user] = await Promise.all([
      this.vehicleRepo.findAccessibleVehicleIds(session.user.id),
      this.userRepo.getUserPreferredUnits(session.user.id),
    ]);

    // Early return if no vehicles are found for the user
    if (vehicles.length === 0) return [];

    return await this.fetchTimelineItems(vehicles, user);
  }

  // Fetch the events and push them into a single items array with correct formatting
  private async fetchTimelineItems(
    vehicles: string[],
    userPreferences: UserUnits,
  ): Promise<TimelineItem[]> {
    const items: TimelineItem[] = [];

    // Fetch all events in parallel for performance
    const [refills, maintenances, completedTodos] = await Promise.all([
      this.prisma.refill.findMany({
        where: { vehicleId: { in: vehicles } },
        select: this.timelineTransformer.DBSelect_refill(),
        orderBy: { date: "desc" },
      }),
      this.prisma.maintenance.findMany({
        where: { vehicleId: { in: vehicles } },
        orderBy: { date: "desc" },
        select: this.timelineTransformer.DBSelect_maintenance(),
      }),
      this.prisma.todo.findMany({
        where: {
          AND: { vehicleId: { in: vehicles }, completedAt_date: { not: null } },
        },
        orderBy: { completedAt_date: "desc" },
        select: this.timelineTransformer.DBSelect_todo(),
      }),
    ]);

    // Push each event type into the items array with the correct formatting
    items.push(
      ...refills.map((refill) =>
        this.timelineTransformer.toRefillItem(refill, userPreferences),
      ),
    );

    items.push(
      ...maintenances.map((maintenance) =>
        this.timelineTransformer.toMaintenanceItem(maintenance),
      ),
    );

    items.push(
      ...completedTodos.map((todo) =>
        this.timelineTransformer.toTodoItem(todo),
      ),
    );

    // Sort all items by timestamp descending
    items.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    return items;
  }
}
