import { UnitConversionService } from "../utils/unit-conversion.service";
import { Injectable } from "@nestjs/common";
import { AppBadRequestException, AppNotFoundException } from "src/exceptions";
import { RefillOutput, Refill, RefillSeries } from "@repo/validation";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { PrismaService } from "src/prisma/prisma.service";
import { AuthValidationService } from "src/utils/authValidation.service";
import { RefillsTransformerService } from "./refills.transformer.service";
import { RefillsValidationService } from "./refills.validation.service";
import { RefillsConsumptionService } from "./refills.consumption.service";
import { RefillsRepository } from "./refills.repository.service";
import { UserRepository } from "../user/user.repository.service";

// Bounds the payload for pathological histories (fleet vehicles refuelled daily
// for years). Ordinary vehicles never come close.
const REFILL_SERIES_LIMIT = 1000;

@Injectable()
export class RefillsService {
  constructor(
    private prisma: PrismaService,
    private unitConversion: UnitConversionService,
    private authValidation: AuthValidationService,
    private refillTransformer: RefillsTransformerService,
    private refillValidation: RefillsValidationService,
    private refillRepository: RefillsRepository,
    private refillConsumption: RefillsConsumptionService,
    private userRepository: UserRepository,
  ) {}

  async createRefill(
    userSession: UserSession,
    refillDto: RefillOutput,
  ): Promise<Refill> {
    // 1. Check if the user has permission to create logs for the vehicle
    const vehicle = await this.authValidation.canCreateRecord(
      userSession.user.id,
      refillDto.vehicleId,
      "Refill",
    );

    // 2. Fetch user unit preferences
    const preferences = await this.userRepository.getUserPreferredUnits(
      userSession.user.id,
    );

    // normalize values
    const { odometer, fuelAmount, ...refillData } = refillDto;
    const normalizedOdometer = this.unitConversion.normalizeOdometer(
      odometer,
      vehicle.odometerType,
    );
    const normalizedFuelLiters = this.unitConversion.normalizeFuelAmount(
      fuelAmount,
      preferences.volumeUnit,
    );

    // fetch adjacent refills by date and validate odometer value
    // And validate that refillData has valid odometer value for the date.
    const { previousRefill, nextRefill } =
      await this.refillRepository.findAdjacentRefills(
        vehicle.id,
        refillData.date,
      );
    this.refillValidation.validateOdometerValue(
      normalizedOdometer,
      previousRefill,
      nextRefill,
    );

    // 3. Calculate consumption values for the new refill
    // Returns consumption values and validFuel amount and valid units
    const consumptionResult =
      await this.refillConsumption.calculateRefillConsumption(
        refillDto,
        normalizedOdometer,
        normalizedFuelLiters,
      );

    // 5. Start transaction to create the refill and update affected refills
    const createdRefill = await this.prisma.$transaction(async (tx) => {
      // 1. Create the new refill
      const newRefill = await tx.refill.create({
        data: {
          userId: userSession.user.id,
          ...refillData,
          // normalized values
          odometer: normalizedOdometer,
          fuelAmount_L: normalizedFuelLiters,
          ...consumptionResult,
        },
        include: this.refillTransformer.DB_refill_include(),
      });

      // 2. New refill might affect future full refills, we need to check if one exists and sync its values to take the new refill into account
      await this.refillConsumption.syncAffectedFullRefills(newRefill, tx);

      // 3. if this is the latest refill, update vehicle odometer values to the newly given odometer value
      if (!nextRefill) {
        await tx.vehicle.update({
          where: { id: vehicle.id },
          data: {
            odometer: normalizedOdometer,
            lastRefillOdometer: normalizedOdometer,
          },
        });
      }

      return newRefill;
    });

    return this.refillTransformer.toClientRefill(createdRefill, preferences);
  }

  async deleteRefill(
    userSession: UserSession,
    refillId: string,
  ): Promise<void> {
    const refillToDelete = await this.prisma.refill.findUnique({
      where: { id: refillId },
    });
    if (!refillToDelete) throw new AppNotFoundException();

    const vehicle = await this.authValidation.hasAccessToVehicle(
      userSession.user.id,
      refillToDelete.vehicleId,
    );

    const { nextRefill } = await this.refillRepository.findAdjacentRefills(
      refillToDelete.vehicleId,
      refillToDelete.date,
    );

    await this.prisma.$transaction(async (tx) => {
      // Delete the refill
      await tx.refill.delete({ where: { id: refillId } });

      // If not latest, recalculate possible next full refill
      if (nextRefill) {
        await this.refillConsumption.recalculateNextFullRefill(
          refillToDelete.vehicleId,
          refillToDelete.date,
          tx,
        );
        return;
      }

      // Validate and correct the vehicle odometer values
      const absoluteLatestRefill = await this.refillRepository.findLatestRefill(
        vehicle.id,
        tx,
      );
      const currentOdometer = absoluteLatestRefill
        ? absoluteLatestRefill.odometer
        : vehicle.initialOdometer || null;

      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: {
          odometer: currentOdometer,
          lastRefillOdometer: currentOdometer,
        },
      });
    });
  }

  async editRefill(
    userSession: UserSession,
    refillId: string,
    refillDto: RefillOutput,
  ): Promise<Refill> {
    const existingRefill = await this.prisma.refill.findUnique({
      where: { id: refillId },
    });
    if (!existingRefill) throw new AppNotFoundException();

    // VehicleId removed as users cannot change refill vehicle

    const {
      vehicleId: _vehicleId,
      odometer,
      fuelAmount,
      ...refillData
    } = refillDto;

    // Validate user access to the log and fetch user unit preferences
    const vehicle = await this.authValidation.hasAccessToVehicle(
      userSession.user.id,
      existingRefill.vehicleId,
    );
    const userPreferences = await this.userRepository.getUserPreferredUnits(
      userSession.user.id,
    );

    // Normalize values
    const normalizedOdometer = this.unitConversion.normalizeOdometer(
      odometer,
      vehicle.odometerType,
    );
    const normalizedFuelVolume = this.unitConversion.normalizeFuelAmount(
      fuelAmount,
      userPreferences.volumeUnit,
    );

    // Validate odometer against adjacent refills, excluding self
    const { previousRefill, nextRefill } =
      await this.refillRepository.findAdjacentRefills(
        vehicle.id,
        refillData.date,
        undefined,
        { excludeRefillId: refillId },
      );
    this.refillValidation.validateOdometerValue(
      normalizedOdometer,
      previousRefill,
      nextRefill,
    );

    // Calculate new consumption values
    const newConsumptionResult =
      await this.refillConsumption.calculateRefillConsumption(
        refillDto,
        normalizedOdometer,
        normalizedFuelVolume,
      );

    const updatedRefill = await this.prisma.$transaction(async (tx) => {
      //  1. Update the refill and add its new calculated consumption values
      const updatedRefill = await tx.refill.update({
        where: { id: refillId },
        data: {
          ...refillData,
          odometer: normalizedOdometer,
          fuelAmount_L: normalizedFuelVolume,
          ...newConsumptionResult,
        },
        include: this.refillTransformer.DB_refill_include(),
      });

      if (nextRefill) {
        // 2. recalculate the new consumption for the next full refill from the original date
        await this.refillConsumption.recalculateNextFullRefill(
          updatedRefill.vehicleId,
          existingRefill.date,
          tx,
        );

        // 2.5 recalculate the new consumption for the next full refill from the new date
        if (refillData.date !== existingRefill.date) {
          await this.refillConsumption.recalculateNextFullRefill(
            updatedRefill.vehicleId,
            updatedRefill.date,
            tx,
          );
        }
      }

      // Validate and correct the vehicle odometer values
      const absoluteLatestRefill = await this.refillRepository.findLatestRefill(
        vehicle.id,
        tx,
      );
      const currentOdometer = absoluteLatestRefill
        ? absoluteLatestRefill.odometer
        : vehicle.initialOdometer || null;

      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: {
          odometer: currentOdometer,
          lastRefillOdometer: currentOdometer,
        },
      });

      return updatedRefill;
    });

    return this.refillTransformer.toClientRefill(
      updatedRefill,
      userPreferences,
    );
  }

  async getRefillById(
    userSession: UserSession,
    refillId: string,
  ): Promise<Refill> {
    const refill = await this.prisma.refill.findUnique({
      where: { id: refillId },
      include: this.refillTransformer.DB_refill_include(),
    });

    if (!refill) throw new AppNotFoundException();

    // Validate user has access to the vehicle this refill belongs to
    await this.authValidation.hasAccessToVehicle(
      userSession.user.id,
      refill.vehicle.id,
    );

    const user = await this.prisma.user.findUnique({
      where: { id: userSession.user.id },
      select: {
        volumeUnit: true,
        consumptionUnitCode_distance: true,
        consumptionUnitCode_hour: true,
      },
    });

    if (!user) throw new AppNotFoundException();

    return this.refillTransformer.toClientRefill(refill, user);
  }

  /**
   * The vehicle's full consumption history, unfiltered.
   *
   * Ranges and buckets are the client's job: one cache entry per vehicle lets
   * every chart slice it differently without a refetch, and at ~60 bytes a
   * point even a decade of refills is a fraction of the JS needed to draw it.
   */
  async getRefillSeries(
    UserSession: UserSession,
    vehicleId: string,
  ): Promise<RefillSeries> {
    const vehicle = await this.authValidation.hasAccessToVehicle(
      UserSession.user.id,
      vehicleId,
    );

    const user = await this.prisma.user.findUnique({
      where: { id: UserSession.user.id },
      select: {
        consumptionUnitCode_distance: true,
        consumptionUnitCode_hour: true,
      },
    });

    if (!user) throw AppBadRequestException.formError("User not found");

    // Newest first so the cap keeps recent history, then flipped for the client
    const recentPoints = await this.prisma.refill.findMany({
      where: {
        vehicleId,
        validUnits: { not: null },
        validFuelVolume: { not: null },
      },
      select: {
        date: true,
        odometer: true,
        validUnits: true,
        validFuelVolume: true,
        validPeriodCost: true,
      },
      orderBy: { date: "desc" },
      take: REFILL_SERIES_LIMIT + 1,
    });

    const truncated = recentPoints.length > REFILL_SERIES_LIMIT;

    return {
      points: recentPoints.slice(0, REFILL_SERIES_LIMIT).reverse(),
      units: {
        consumptionUnitCode:
          vehicle.odometerType === "HOUR"
            ? user.consumptionUnitCode_hour
            : user.consumptionUnitCode_distance,
        odometerType: vehicle.odometerType,
      },
      truncated,
    };
  }
}
