import { Module } from "@nestjs/common";
import { ShoppingListController } from "./shopping-list.controller";
import { ShoppingListService } from "./shopping-list.service";
import { PrismaService } from "src/prisma/prisma.service";
import { AuthValidationModule } from "../utils/authValidation.module";

@Module({
  imports: [AuthValidationModule],
  controllers: [ShoppingListController],
  providers: [ShoppingListService, PrismaService],
  exports: [ShoppingListService],
})
export class ShoppingListModule {}
