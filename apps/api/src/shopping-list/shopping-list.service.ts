import { Injectable } from "@nestjs/common";
import type { Prisma } from "prisma/generated/client";
import { AppNotFoundException } from "src/exceptions";
import { ShoppingItem, ShoppingItemInput } from "@repo/validation";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { PrismaService } from "src/prisma/prisma.service";
import { AuthValidationService } from "src/utils/authValidation.service";
import { VehicleAccessPrisma } from "../auth/vehicle-access.prisma";

const ShoppingListDB_Select = {
  id: true,
  vehicleId: true,
  name: true,
  price: true,
  isPurchased: true,
  purchasedAt: true,
  createdAt: true,
} satisfies Prisma.ShoppingListItemSelect;

@Injectable()
export class ShoppingListService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authValidation: AuthValidationService,
  ) {}

  async createItem(
    userSession: UserSession,
    itemDto: ShoppingItemInput,
  ): Promise<ShoppingItem> {
    await this.authValidation.canCreateRecord(
      userSession.user.id,
      itemDto.vehicleId,
      "ShoppingListItem",
    );

    return await this.prisma.$transaction(async (tx) => {
      return tx.shoppingListItem.create({
        data: {
          ...itemDto,
          createdById: userSession.user.id,
        },
        select: ShoppingListDB_Select,
      });
    });
  }

  async getAllItems(userSession: UserSession): Promise<ShoppingItem[]> {
    return this.prisma.shoppingListItem.findMany({
      where: { ...VehicleAccessPrisma.nestedForUser(userSession.user.id) },
      select: ShoppingListDB_Select,
      orderBy: { createdAt: "asc" },
    });
  }

  async getItemsForVehicle(
    userSession: UserSession,
    vehicleId: string,
  ): Promise<ShoppingItem[]> {
    return this.prisma.shoppingListItem.findMany({
      where: {
        vehicleId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
      select: ShoppingListDB_Select,
      orderBy: { createdAt: "asc" },
    });
  }

  async toggleItemPurchased(
    userSession: UserSession,
    itemId: string,
    isPurchased: boolean,
  ): Promise<ShoppingItem> {
    const result = await this.prisma.shoppingListItem.update({
      where: {
        id: itemId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
      data: {
        isPurchased,
        purchasedAt: isPurchased ? new Date() : null,
      },
      select: ShoppingListDB_Select,
    });

    if (!result) throw new AppNotFoundException();

    return result;
  }

  async deleteItem(userSession: UserSession, itemId: string) {
    const item = await this.prisma.shoppingListItem.findUnique({
      where: {
        id: itemId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
      include: { vehicle: { select: { ownerId: true } } },
    });
    if (!item) throw new AppNotFoundException();

    await this.prisma.shoppingListItem.delete({ where: { id: item.id } });
  }
}
