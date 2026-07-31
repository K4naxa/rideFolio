import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import {
  completedTodoQuerySchema,
  todoSchema,
  type CompletedTodoQuery,
  type TodoInput,
} from "@repo/validation";
import type { UserSession } from "@thallesp/nestjs-better-auth";
import { Session } from "@thallesp/nestjs-better-auth";
import { ZodValidationPipe } from "src/pipes/zod-validation.pipe";

import { TodosService } from "src/todos/todos.service";
import z from "zod";

@Controller("todos")
export class TodosController {
  constructor(private todoservice: TodosService) {}

  @Post()
  async createTodo(
    @Session() userSession: UserSession,
    @Body(new ZodValidationPipe(todoSchema)) todoDto: TodoInput,
  ) {
    return await this.todoservice.createTodo(userSession, todoDto);
  }

  @Get("active")
  async getActiveTodos(@Session() userSession: UserSession) {
    return await this.todoservice.getActiveTodos(userSession);
  }

  @Get("completed")
  async getCompletedTodos(
    @Session() userSession: UserSession,
    @Query(new ZodValidationPipe(completedTodoQuerySchema))
    query: CompletedTodoQuery,
  ) {
    return await this.todoservice.getCompletedTodos(userSession, query);
  }

  @Get(":todoId")
  async getTodoById(
    @Session() userSession: UserSession,
    @Param("todoId", new ZodValidationPipe(z.cuid2())) todoId: string,
  ) {
    return await this.todoservice.getTodoById(userSession, todoId);
  }

  @Get("vehicle/:vehicleId")
  async getTodos(
    @Session() userSession: UserSession,
    @Param("vehicleId", new ZodValidationPipe(z.cuid2())) vehicleId: string,
  ) {
    return await this.todoservice.getVehicleTodos(userSession, vehicleId);
  }
  @Patch(":todoId/toggle")
  async toggleTodo(
    @Session() userSession: UserSession,
    @Param("todoId", new ZodValidationPipe(z.cuid2())) todoId: string,
    @Body("complete", new ZodValidationPipe(z.boolean())) complete: boolean,
  ) {
    return await this.todoservice.toggleTodoCompletion(
      userSession,
      todoId,
      complete,
    );
  }
  @Delete(":todoId")
  async deleteTodo(
    @Session() userSession: UserSession,
    @Param("todoId", new ZodValidationPipe(z.cuid2())) todoId: string,
  ) {
    await this.todoservice.deleteTodo(userSession, todoId);
    return { status: "success" };
  }

  @Put(":todoId")
  async updateTodo(
    @Session() userSession: UserSession,
    @Param("todoId", new ZodValidationPipe(z.cuid2())) todoId: string,
    @Body(new ZodValidationPipe(todoSchema)) todoDto: TodoInput,
  ) {
    return await this.todoservice.updateTodo(userSession, todoId, todoDto);
  }
}
