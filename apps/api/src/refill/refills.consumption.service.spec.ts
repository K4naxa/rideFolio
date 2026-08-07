import { Test, TestingModule } from "@nestjs/testing";
import { RefillsValidationService } from "src/refill/refills.validation.service";
import { RefillsConsumptionService } from "src/refill/refills.consumption.service";
import { RefillsRepository } from "src/refill/refills.repository.service";

describe("RefillsConsumptionService", () => {
  let service: RefillsConsumptionService;

  let mockRefillsRepo: {
    findPreviousFullRefill: jest.Mock;
    getRefillsBetweenDates: jest.Mock;
    findNextFullRefillFromDate: jest.Mock;
  };
  let mockValidationService: any;
  let mockTx: any; // Used to spy on Prisma transaction updates

  beforeEach(async () => {
    mockRefillsRepo = {
      findPreviousFullRefill: jest.fn(),
      getRefillsBetweenDates: jest.fn(),
      findNextFullRefillFromDate: jest.fn(),
    };

    mockValidationService = {};

    // Mock a basic Prisma transaction client with an update method we can spy on
    mockTx = {
      refill: {
        update: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RefillsConsumptionService,
        { provide: RefillsRepository, useValue: mockRefillsRepo },
        { provide: RefillsValidationService, useValue: mockValidationService },
      ],
    }).compile();

    service = module.get<RefillsConsumptionService>(RefillsConsumptionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // =====================================================================
  // 1. Core Consumption Calculations (calculateRefillConsumption)
  // =====================================================================
  describe("calculateRefillConsumption", () => {
    it("should return nulls if the new refill is a partial refill", async () => {
      const partialRefill = { fullRefill: false } as any;
      const result = await service.calculateRefillConsumption(
        partialRefill,
        1000,
        50,
        mockTx,
      );

      expect(result).toEqual({
        validUnits: null,
        validFuelVolume: null,
        validPeriodCost: null,
      });
      expect(mockRefillsRepo.findPreviousFullRefill).not.toHaveBeenCalled();
    });

    it("should return nulls if there is no previous full refill available at all", async () => {
      const fullRefill = {
        fullRefill: true,
        vehicleId: "v1",
        date: new Date(),
      } as any;
      mockRefillsRepo.findPreviousFullRefill.mockResolvedValue(null);

      const result = await service.calculateRefillConsumption(
        fullRefill,
        1000,
        50,
        mockTx,
      );
      expect(result).toEqual({
        validUnits: null,
        validFuelVolume: null,
        validPeriodCost: null,
      });
    });

    it("should return nulls without querying if the refill itself is marked as having missed the previous one", async () => {
      // A skipped previous refill breaks the consumption chain at this refill,
      // so the service must bail out before even looking for a previous full refill.
      const skippedRefill = {
        fullRefill: true,
        skippedRefill: true,
        vehicleId: "v1",
        date: new Date(),
      } as any;

      const result = await service.calculateRefillConsumption(
        skippedRefill,
        1000,
        50,
        mockTx,
      );

      expect(result).toEqual({
        validUnits: null,
        validFuelVolume: null,
        validPeriodCost: null,
      });
      expect(mockRefillsRepo.findPreviousFullRefill).not.toHaveBeenCalled();
    });

    it("should correctly calculate a normal creation (full refill back-to-back with no partials)", async () => {
      const newRefill = {
        fullRefill: true,
        vehicleId: "v1",
        date: new Date("2026-07-10"),
        costTotal: 72,
      } as any;
      const prevRefill = {
        date: new Date("2026-07-01"),
        odometer: 10000,
      } as any;

      mockRefillsRepo.findPreviousFullRefill.mockResolvedValue(prevRefill);
      mockRefillsRepo.getRefillsBetweenDates.mockResolvedValue([]); // No intermediate refills

      const result = await service.calculateRefillConsumption(
        newRefill,
        10500,
        40,
        mockTx,
      );

      expect(result).toEqual({
        validUnits: 500,
        validFuelVolume: 40,
        validPeriodCost: 72,
      });
      // Both lookups must run on the transaction client so they see the transaction's own writes
      expect(mockRefillsRepo.findPreviousFullRefill).toHaveBeenCalledWith(
        "v1",
        newRefill.date,
        mockTx,
      );
      expect(mockRefillsRepo.getRefillsBetweenDates).toHaveBeenCalledWith(
        "v1",
        newRefill.date,
        prevRefill.date,
        mockTx,
      );
    });

    it("should correctly calculate taking intermediate partial refills into account", async () => {
      const newRefill = {
        fullRefill: true,
        vehicleId: "v1",
        date: new Date("2026-07-10"),
        costTotal: 70,
      } as any;
      const prevRefill = {
        date: new Date("2026-07-01"),
        odometer: 10000,
      } as any;

      mockRefillsRepo.findPreviousFullRefill.mockResolvedValue(prevRefill);
      mockRefillsRepo.getRefillsBetweenDates.mockResolvedValue([
        { fuelAmount_L: 10, costTotal: 18 },
        { fuelAmount_L: 15, costTotal: 27 },
      ]); // 25L of un-tracked fuel from partials

      const result = await service.calculateRefillConsumption(
        newRefill,
        10600,
        40,
        mockTx,
      );

      // 10600 - 10000 = 600 units. 10 + 15 + 40 = 65 liters. 18 + 27 + 70 = 115 cost.
      expect(result).toEqual({
        validUnits: 600,
        validFuelVolume: 65,
        validPeriodCost: 115,
      });
    });

    it("should null the period cost when a refill in the period has no cost logged", async () => {
      // Consumption is still valid — only the cost total is untrustworthy, since
      // summing around the missing price would silently understate the period.
      const newRefill = {
        fullRefill: true,
        vehicleId: "v1",
        date: new Date("2026-07-10"),
        costTotal: 70,
      } as any;
      const prevRefill = {
        date: new Date("2026-07-01"),
        odometer: 10000,
      } as any;

      mockRefillsRepo.findPreviousFullRefill.mockResolvedValue(prevRefill);
      mockRefillsRepo.getRefillsBetweenDates.mockResolvedValue([
        { fuelAmount_L: 10, costTotal: 18 },
        { fuelAmount_L: 15, costTotal: null },
      ]);

      const result = await service.calculateRefillConsumption(
        newRefill,
        10600,
        40,
        mockTx,
      );

      expect(result).toEqual({
        validUnits: 600,
        validFuelVolume: 65,
        validPeriodCost: null,
      });
    });

    it("should null the period cost when the closing refill itself has no cost logged", async () => {
      const newRefill = {
        fullRefill: true,
        vehicleId: "v1",
        date: new Date("2026-07-10"),
        costTotal: null,
      } as any;
      const prevRefill = {
        date: new Date("2026-07-01"),
        odometer: 10000,
      } as any;

      mockRefillsRepo.findPreviousFullRefill.mockResolvedValue(prevRefill);
      mockRefillsRepo.getRefillsBetweenDates.mockResolvedValue([
        { fuelAmount_L: 10, costTotal: 18 },
      ]);

      const result = await service.calculateRefillConsumption(
        newRefill,
        10600,
        40,
        mockTx,
      );

      expect(result).toEqual({
        validUnits: 600,
        validFuelVolume: 50,
        validPeriodCost: null,
      });
    });
  });

  // =====================================================================
  // 2. Recalculating Next Full Prisma.RefillModel (recalculateNextFullRefill)
  //    (Simulates what happens during Edit or Delete)
  // =====================================================================
  describe("recalculateNextFullRefill", () => {
    it("should exit early and do nothing if no next full refill exists", async () => {
      mockRefillsRepo.findNextFullRefillFromDate.mockResolvedValue(null);

      await service.recalculateNextFullRefill("v1", new Date(), mockTx);

      expect(mockTx.refill.update).not.toHaveBeenCalled();
    });

    it("should accurately calculate and update the database for the next full refill", async () => {
      const nextRefill = {
        id: "next-1",
        fullRefill: true,
        vehicleId: "v1",
        date: new Date("2026-08-01"),
        odometer: 11000,
        fuelAmount_L: 50,
      } as any;
      const prevRefill = {
        date: new Date("2026-07-01"),
        odometer: 10000,
      } as any; // The refill we just edited

      mockRefillsRepo.findNextFullRefillFromDate.mockResolvedValue(nextRefill);

      // We spy on the service's own method so we don't have to duplicate the logic setup
      const calculateSpy = jest
        .spyOn(service, "calculateRefillConsumption")
        .mockResolvedValue({
          validUnits: 1000,
          validFuelVolume: 60,
          validPeriodCost: 105,
        });

      await service.recalculateNextFullRefill("v1", prevRefill.date, mockTx);

      // The recalculation must feed the NEXT refill's own stored values back into the calculator
      expect(calculateSpy).toHaveBeenCalledWith(
        nextRefill,
        nextRefill.odometer,
        nextRefill.fuelAmount_L,
        mockTx,
      );
      expect(mockTx.refill.update).toHaveBeenCalledWith({
        where: { id: "next-1" },
        data: { validUnits: 1000, validFuelVolume: 60, validPeriodCost: 105 },
      });
    });
  });

  // =====================================================================
  // 3. Syncing Affected Refills (syncAffectedFullRefills)
  //    (Simulates what happens during Creation)
  // =====================================================================
  describe("syncAffectedFullRefills", () => {
    it("should do nothing if inserted at the end of the timeline (no next full refill)", async () => {
      const newRefill = {
        vehicleId: "v1",
        date: new Date(),
        fullRefill: true,
      } as any;
      mockRefillsRepo.findNextFullRefillFromDate.mockResolvedValue(null);

      await service.syncAffectedFullRefills(newRefill, mockTx);

      expect(mockTx.refill.update).not.toHaveBeenCalled();
    });

    it("should invalidate the next full refill if the newly inserted refill is a SKIPPED refill (not full)", async () => {
      const newRefill = {
        vehicleId: "v1",
        date: new Date(),
        skippedRefill: true,
        fullRefill: false,
      } as any;
      const nextRefill = { id: "next-1", fullRefill: true } as any;

      mockRefillsRepo.findNextFullRefillFromDate.mockResolvedValue(nextRefill);

      await service.syncAffectedFullRefills(newRefill, mockTx);

      // The lookup runs inside createRefill's transaction, so it must use the tx client
      expect(mockRefillsRepo.findNextFullRefillFromDate).toHaveBeenCalledWith(
        "v1",
        newRefill.date,
        mockTx,
      );
      // It should instantly set the next full refill's consumption to nulls
      expect(mockTx.refill.update).toHaveBeenCalledWith({
        where: { id: "next-1" },
        data: {
          validUnits: null,
          validFuelVolume: null,
          validPeriodCost: null,
        },
      });
    });

    it("should trigger a recalculation if the newly inserted refill is a FULL refill", async () => {
      const newRefill = {
        vehicleId: "v1",
        date: new Date("2026-07-10"),
        fullRefill: true,
        skippedRefill: false,
      } as any;
      const nextRefill = { id: "next-1", fullRefill: true } as any;

      mockRefillsRepo.findNextFullRefillFromDate.mockResolvedValue(nextRefill);

      // Spy on the recalculator to ensure it gets called
      const recalculateSpy = jest
        .spyOn(service, "recalculateNextFullRefill")
        .mockResolvedValue();

      await service.syncAffectedFullRefills(newRefill, mockTx);

      expect(recalculateSpy).toHaveBeenCalledWith("v1", newRefill.date, mockTx);
      expect(mockTx.refill.update).not.toHaveBeenCalled(); // The spy intercepted it, which is correct
    });

    it("should trigger a recalculation if the newly inserted refill is a PARTIAL refill", async () => {
      const newRefill = {
        vehicleId: "v1",
        date: new Date("2026-07-10"),
        fullRefill: false,
        skippedRefill: false,
      } as any;
      const nextRefill = { id: "next-1", fullRefill: true } as any;

      mockRefillsRepo.findNextFullRefillFromDate.mockResolvedValue(nextRefill);

      const recalculateSpy = jest
        .spyOn(service, "recalculateNextFullRefill")
        .mockResolvedValue();

      await service.syncAffectedFullRefills(newRefill, mockTx);

      expect(recalculateSpy).toHaveBeenCalledWith("v1", newRefill.date, mockTx);
    });
  });
});
