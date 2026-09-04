import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { TimelineItem } from "@repo/validation";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { VehicleRepository } from "../vehicles/vehicleRepository";
import { RefillsTransformerService } from "../refill/refills.transformer.service";
import { MaintenanceTransformerService } from "../logs/maintenance/maintenance.transformer.service";
import { TodoFormatterService } from "../todos/todoFormatter.service";
import { UserRepository } from "src/user/user.repository.service";

import { Prisma } from "prisma/generated/client";

@Injectable()
export class TimelineService {
  constructor(
    private prisma: PrismaService,
    private vehicleRepo: VehicleRepository,
    private refillTransformer: RefillsTransformerService,
    private maintenanceTransformer: MaintenanceTransformerService,
    private todoTransformer: TodoFormatterService,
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
    userPreferences: Pick<
      Prisma.UserModel,
      "volumeUnit" | "consumptionUnitCode_distance" | "consumptionUnitCode_hour"
    >,
  ): Promise<TimelineItem[]> {
    const items: TimelineItem[] = [];

    // Fetch all events in parallel for performance
    const [refills, maintenances, completedTodos] = await Promise.all([
      this.prisma.refill.findMany({
        where: { vehicleId: { in: vehicles } },
        include: this.refillTransformer.DB_refill_include(),
        orderBy: { date: "desc" },
      }),
      this.prisma.maintenance.findMany({
        where: { vehicleId: { in: vehicles } },
        orderBy: { date: "desc" },
        include: this.maintenanceTransformer.DB_ClientMaintenance_include(),
      }),
      this.prisma.todo.findMany({
        where: {
          AND: { vehicleId: { in: vehicles }, completedAt_date: { not: null } },
        },
        orderBy: { completedAt_date: "desc" },
        include: this.todoTransformer.DB_include_baseTodo(),
      }),
    ]);

    // Push each event type into the items array with the correct formatting
    items.push(
      ...refills.map((refill) => ({
        type: "refill" as const,
        timestamp: refill.date,
        data: this.refillTransformer.toClientRefill(refill, userPreferences),
      })),
    );

    items.push(
      ...maintenances.map((maintenance) => ({
        type: "maintenance" as const,
        timestamp: maintenance.date,
        data: this.maintenanceTransformer.toClientFormat(maintenance),
      })),
    );

    items.push(
      ...completedTodos.map((todo) => ({
        type: "todo" as const,
        timestamp: todo.completedAt_date!,
        data: this.todoTransformer.toBaseTodo(todo),
      })),
    );

    // Sort all items by timestamp descending
    items.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    return items;
  }
}
