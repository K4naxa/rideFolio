import { Injectable } from "@nestjs/common";
import { AppNotFoundException } from "src/exceptions";
import { BaseTodo, TodoSchemaType } from "@repo/validation";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { PrismaService } from "src/prisma/prisma.service";
import { AuthValidationService } from "src/utils/authValidation.service";
import { UnitConversionService } from "src/utils/unit-conversion.service";
import { TodoFormatterService } from "src/todos/todoFormatter.service";
import { VehicleAccessPrisma } from "../auth/vehicle-access.prisma";

@Injectable()
export class TodosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly unitConversion: UnitConversionService,
    private readonly authValidation: AuthValidationService,
    private readonly todoFormatter: TodoFormatterService,
  ) {}

  async createTodo(
    userSession: UserSession,
    todoDto: TodoSchemaType,
  ): Promise<BaseTodo> {
    // validate and enforce access
    const vehicle = await this.authValidation.canCreateRecord(
      userSession.user.id,
      todoDto.vehicleId,
      "Todo",
    );

    const newTodo = await this.prisma.$transaction(async (tx) => {
      return tx.todo.create({
        data: {
          vehicleId: todoDto.vehicleId,
          title: todoDto.title,
          description: todoDto.description,
          isCompleted: false,
          dueDate: todoDto.dueDate ? new Date(todoDto.dueDate) : null,
          dueOdometer: todoDto.dueOdometer
            ? this.unitConversion.normalizeOdometer(
                todoDto.dueOdometer,
                vehicle.odometerType,
              )
            : null,
          createdById: userSession.user.id,
        },
        include: this.todoFormatter.DB_include_baseTodo(),
      });
    });

    return this.todoFormatter.toBaseTodo(newTodo);
  }

  async getActiveTodos(userSession: UserSession): Promise<BaseTodo[]> {
    const todos = await this.prisma.todo.findMany({
      where: {
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
        isCompleted: false,
      },
      include: this.todoFormatter.DB_include_baseTodo(),
      orderBy: {
        createdAt: "desc",
      },
    });

    const formattedTodos = todos.map((todo) =>
      this.todoFormatter.toBaseTodo(todo),
    );
    return formattedTodos.sort((a, b) => {
      if (
        (a.dueDate?.overdue && !b.dueDate?.overdue) ||
        (a.dueOdometer?.overdue && !b.dueOdometer?.overdue)
      )
        return -1;
      if (
        (a.dueOdometer?.overdue && !b.dueOdometer?.overdue) ||
        (a.dueDate?.overdue && !b.dueDate?.overdue)
      )
        return 1;
      return 0;
    });
  }

  async getCompletedTodos(userSession: UserSession): Promise<BaseTodo[]> {
    const todos = await this.prisma.todo.findMany({
      where: {
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
        isCompleted: true,
      },
      include: this.todoFormatter.DB_include_baseTodo(),
      orderBy: {
        createdAt: "desc",
      },
    });

    return todos.map((todo) => this.todoFormatter.toBaseTodo(todo));
  }
  async getTodoById(
    userSession: UserSession,
    todoId: string,
  ): Promise<BaseTodo> {
    const todo = await this.prisma.todo.findUnique({
      where: {
        id: todoId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
      include: this.todoFormatter.DB_include_baseTodo(),
    });

    if (!todo) throw new AppNotFoundException();

    return this.todoFormatter.toBaseTodo(todo);
  }

  async getVehicleTodos(
    userSession: UserSession,
    vehicleId: string,
  ): Promise<BaseTodo[]> {
    // Validate vehicle access
    await this.authValidation.hasAccessToVehicle(
      userSession.user.id,
      vehicleId,
    );

    // fetch todos
    const todos = await this.prisma.todo.findMany({
      where: { vehicleId },
      include: this.todoFormatter.DB_include_baseTodo(),
      orderBy: {
        isCompleted: "asc",
        createdAt: "asc",
      },
    });

    return todos.map((todo) => this.todoFormatter.toBaseTodo(todo));
  }

  async toggleTodoCompletion(
    userSession: UserSession,
    todoId: string,
    complete: boolean,
  ): Promise<BaseTodo> {
    // Find the vehicle and validate access
    const vehicle = await this.prisma.todo
      .findUniqueOrThrow({
        where: {
          id: todoId,
          ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
        },
        select: { vehicle: { select: { odometer: true } } },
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
          completedAt_odometer: null,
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
        completedAt_odometer: vehicle.odometer,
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

  async updateTodo(
    userSession: UserSession,
    todoId: string,
    todoDto: TodoSchemaType,
  ): Promise<BaseTodo> {
    const vehicle = await this.prisma.todo
      .findFirstOrThrow({
        where: {
          id: todoId,
          ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
        },
        select: { vehicle: true },
      })
      .then((r) => r.vehicle);

    // Normalize odometer values
    const { dueOdometer, dueDate, ...directFields } = todoDto;
    const normalizedDueOdometer = dueOdometer
      ? this.unitConversion.normalizeOdometer(dueOdometer, vehicle.odometerType)
      : null;

    // Update
    const updatedTodo = await this.prisma.todo.update({
      where: { id: todoId },
      data: {
        ...directFields,
        dueDate: dueDate ? new Date(dueDate) : null,
        dueOdometer: normalizedDueOdometer,
      },
      include: this.todoFormatter.DB_include_baseTodo(),
    });

    return this.todoFormatter.toBaseTodo(updatedTodo);
  }
}
