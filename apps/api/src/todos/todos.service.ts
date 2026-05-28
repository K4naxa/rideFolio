import { Injectable } from '@nestjs/common';
import { AppNotFoundException } from 'src/exceptions';
import { Vehicle } from 'prisma/generated/client';
import { BaseTodo, TodoSchemaType } from '@repo/validation';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuthValidationService } from 'src/utils/authValidation.service';
import { UnitConversionService } from 'src/utils/unit-conversion.service';
import { TodoFormatterService } from 'src/todos/todoFormatter.service';
import { VehicleAccessPrisma } from '../auth/vehicle-access.prisma';

@Injectable()
export class TodosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly unitConversion: UnitConversionService,
    private readonly authValidation: AuthValidationService,
    private readonly todoFormatter: TodoFormatterService,
  ) {}

  async createTodo(userSession: UserSession, todoDto: TodoSchemaType): Promise<BaseTodo> {
    // validate and enforce access
    const vehicle = await this.authValidation.canCreateRecord(userSession.user.id, todoDto.vehicleId, 'Todo');

    const { dueOdometer_km, dueOdometer_hour } = this.normalizeOdometerForStorage(todoDto.dueOdometer, vehicle);

    const newTodo = await this.prisma.$transaction(async (tx) => {
      return tx.todo.create({
        data: {
          vehicleId: todoDto.vehicleId,
          title: todoDto.title,
          description: todoDto.description,
          isCompleted: false,
          dueDate: todoDto.dueDate ? new Date(todoDto.dueDate) : null,
          dueOdometer_km,
          dueOdometer_hour,
          createdById: userSession.user.id,
        },
        include: this.todoFormatter.DB_include_baseTodo(),
      });
    });

    return this.todoFormatter.toBaseTodo(newTodo);
  }

  async getActiveTodos(userSession: UserSession): Promise<BaseTodo[]> {
    const todos = await this.prisma.todo.findMany({
      where: { ...VehicleAccessPrisma.nestedForUser(userSession.user.id), isCompleted: false },
      include: this.todoFormatter.DB_include_baseTodo(),
      orderBy: {
        createdAt: 'desc',
      },
    });

    const formattedTodos = todos.map((todo) => this.todoFormatter.toBaseTodo(todo));
    return formattedTodos.sort((a, b) => {
      if ((a.dueDate?.overdue && !b.dueDate?.overdue) || (a.dueOdometer?.overdue && !b.dueOdometer?.overdue)) return -1;
      if ((a.dueOdometer?.overdue && !b.dueOdometer?.overdue) || (a.dueDate?.overdue && !b.dueDate?.overdue)) return 1;
      return 0;
    });
  }

  async getCompletedTodos(userSession: UserSession): Promise<BaseTodo[]> {
    const todos = await this.prisma.todo.findMany({
      where: { ...VehicleAccessPrisma.nestedForUser(userSession.user.id), isCompleted: true },
      include: this.todoFormatter.DB_include_baseTodo(),
      orderBy: {
        createdAt: 'desc',
      },
    });

    return todos.map((todo) => this.todoFormatter.toBaseTodo(todo));
  }
  async getTodoById(userSession: UserSession, todoId: string): Promise<BaseTodo> {
    const todo = await this.prisma.todo.findUnique({
      where: { id: todoId, ...VehicleAccessPrisma.nestedForUser(userSession.user.id) },
      include: this.todoFormatter.DB_include_baseTodo(),
    });

    if (!todo) throw new AppNotFoundException();

    return this.todoFormatter.toBaseTodo(todo);
  }

  async getVehicleTodos(userSession: UserSession, vehicleId: string): Promise<BaseTodo[]> {
    // Validate vehicle access
    await this.authValidation.hasAccessToVehicle(userSession.user.id, vehicleId);

    // fetch todos
    const todos = await this.prisma.todo.findMany({
      where: { vehicleId },
      include: this.todoFormatter.DB_include_baseTodo(),
      orderBy: {
        isCompleted: 'asc',
        createdAt: 'asc',
      },
    });

    return todos.map((todo) => this.todoFormatter.toBaseTodo(todo));
  }

  async toggleTodoCompletion(userSession: UserSession, todoId: string, complete: boolean): Promise<BaseTodo> {
    // Find the vehicle and validate access
    const vehicle = await this.prisma.todo
      .findUniqueOrThrow({
        where: { id: todoId, ...VehicleAccessPrisma.nestedForUser(userSession.user.id) },
        select: { vehicle: { select: { odometerType: true, odometer_km: true, odometer_hour: true } } },
      })
      .then((r) => r.vehicle);

    // if toggling !complete
    if (!complete) {
      const updatedTodo = await this.prisma.todo.update({
        where: { id: todoId },
        data: {
          isCompleted: complete,
          completedById: null,
          completedAt_date: null,
          completedAt_km: null,
          completedAt_hour: null,
        },
        include: this.todoFormatter.DB_include_baseTodo(),
      });
      return this.todoFormatter.toBaseTodo(updatedTodo);
    }

    const updatedTodo = await this.prisma.todo.update({
      where: { id: todoId },
      data: {
        isCompleted: true,
        completedById: userSession.user.id,
        completedAt_date: new Date(),
        completedAt_km: vehicle.odometerType === 'HOUR' ? null : vehicle.odometer_km || 0,
        completedAt_hour: vehicle.odometerType === 'HOUR' ? vehicle.odometer_hour || 0 : null,
      },
      include: this.todoFormatter.DB_include_baseTodo(),
    });
    return this.todoFormatter.toBaseTodo(updatedTodo);
  }

  async deleteTodo(userSession: UserSession, todoId: string) {
    await this.prisma.todo.delete({
      where: {
        id: todoId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
    });
  }

  async updateTodo(userSession: UserSession, todoId: string, todoDto: TodoSchemaType): Promise<BaseTodo> {
    const vehicle = await this.prisma.todo
      .findFirstOrThrow({
        where: { id: todoId, ...VehicleAccessPrisma.nestedForUser(userSession.user.id) },
        select: { vehicle: true },
      })
      .then((r) => r.vehicle);

    // Normalize odometer values
    const { dueOdometer, dueDate, ...directFields } = todoDto;
    const { dueOdometer_km, dueOdometer_hour } = this.normalizeOdometerForStorage(dueOdometer, vehicle);

    // Update
    const updatedTodo = await this.prisma.todo.update({
      where: { id: todoId },
      data: {
        ...directFields,
        dueDate: dueDate ? new Date(dueDate) : null,
        dueOdometer_km,
        dueOdometer_hour,
      },
      include: this.todoFormatter.DB_include_baseTodo(),
    });

    return this.todoFormatter.toBaseTodo(updatedTodo);
  }

  //// HELPERS

  private normalizeOdometerForStorage(
    dueOdometer: number | undefined | null,
    vehicle: Vehicle,
  ): { dueOdometer_km: number | null; dueOdometer_hour: number | null } {
    if (!dueOdometer || !vehicle?.odometerType) {
      return { dueOdometer_km: null, dueOdometer_hour: null };
    }

    if (vehicle.odometerType === 'HOUR') {
      return { dueOdometer_km: null, dueOdometer_hour: dueOdometer };
    }

    return {
      dueOdometer_km: this.unitConversion.normalizeOdometer(dueOdometer, vehicle.odometerType),
      dueOdometer_hour: null,
    };
  }
}
