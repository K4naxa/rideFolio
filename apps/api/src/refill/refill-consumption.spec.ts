import { computeConsumption } from "src/refill/refill-consumption";

type Flags = "full" | "partial" | "full-missed" | "partial-missed";

function refill(id: string, flags: Flags, odometer: number, fuelAmount_L: number, costTotal: number | null = null) {
  return {
    id,
    odometer,
    fuelAmount_L,
    costTotal,
    fullRefill: flags === "full" || flags === "full-missed",
    skippedRefill: flags === "full-missed" || flags === "partial-missed",
  };
}

const EMPTY = { validUnits: null, validFuelVolume: null, validPeriodCost: null };

describe("computeConsumption", () => {
  it("returns nothing for a vehicle without refills", () => {
    expect(computeConsumption([]).size).toBe(0);
  });

  it("gives the first full refill no values, since nothing opens its period", () => {
    const values = computeConsumption([refill("a", "full", 10_000, 40, 70)]);

    expect(values.get("a")).toEqual(EMPTY);
  });

  it("closes a period between two full refills", () => {
    const values = computeConsumption([refill("a", "full", 10_000, 40, 70), refill("b", "full", 10_500, 35, 60)]);

    expect(values.get("b")).toEqual({ validUnits: 500, validFuelVolume: 35, validPeriodCost: 60 });
  });

  it("adds partial refills in between to the closing refill's fuel and cost", () => {
    const values = computeConsumption([
      refill("a", "full", 10_000, 40, 70),
      refill("b", "partial", 10_250, 20, 36),
      refill("c", "full", 10_520, 25, 45),
    ]);

    expect(values.get("b")).toEqual(EMPTY);
    expect(values.get("c")).toEqual({ validUnits: 520, validFuelVolume: 45, validPeriodCost: 81 });
  });

  it("ignores partial refills before the first full refill", () => {
    const values = computeConsumption([
      refill("a", "partial", 9_800, 15, 25),
      refill("b", "full", 10_000, 40, 70),
      refill("c", "full", 10_400, 30, 55),
    ]);

    expect(values.get("b")).toEqual(EMPTY);
    expect(values.get("c")).toEqual({ validUnits: 400, validFuelVolume: 30, validPeriodCost: 55 });
  });

  it("breaks the chain at a partial refill marked missed, until the next full refill", () => {
    const values = computeConsumption([
      refill("a", "full", 10_000, 40, 70),
      refill("b", "partial-missed", 10_400, 30, 50),
      refill("c", "full", 10_800, 35, 63),
      refill("d", "full", 11_200, 32, 58),
    ]);

    expect(values.get("c")).toEqual(EMPTY);
    expect(values.get("d")).toEqual({ validUnits: 400, validFuelVolume: 32, validPeriodCost: 58 });
  });

  it("gives a full refill marked missed no values, but lets it open the next period", () => {
    const values = computeConsumption([
      refill("a", "full", 10_000, 40, 70),
      refill("b", "full-missed", 10_900, 38, 66),
      refill("c", "full", 11_300, 31, 54),
    ]);

    expect(values.get("b")).toEqual(EMPTY);
    expect(values.get("c")).toEqual({ validUnits: 400, validFuelVolume: 31, validPeriodCost: 54 });
  });

  it("leaves the period cost empty when a refill in the period has no cost", () => {
    const values = computeConsumption([
      refill("a", "full", 10_000, 40, 70),
      refill("b", "partial", 10_250, 20, null),
      refill("c", "full", 10_520, 25, 45),
    ]);

    expect(values.get("c")).toEqual({ validUnits: 520, validFuelVolume: 45, validPeriodCost: null });
  });

  it("leaves the period cost empty when the closing refill has no cost", () => {
    const values = computeConsumption([refill("a", "full", 10_000, 40, 70), refill("b", "full", 10_500, 35, null)]);

    expect(values.get("b")).toEqual({ validUnits: 500, validFuelVolume: 35, validPeriodCost: null });
  });

  it("does not let a missing cost carry over into the next period", () => {
    const values = computeConsumption([
      refill("a", "full", 10_000, 40, 70),
      refill("b", "full", 10_500, 35, null),
      refill("c", "full", 10_900, 30, 52),
    ]);

    expect(values.get("c")).toEqual({ validUnits: 400, validFuelVolume: 30, validPeriodCost: 52 });
  });

  /*
    Regression for the old editRefill: moving a full refill to a later time computed its period
    against its own pre-edit row, giving 20 km here instead of 520 km. The values now depend only
    on the list as it is after the write.
  */
  it("anchors an edited refill to the previous full refill, not to its own old row", () => {
    const values = computeConsumption([refill("a", "full", 10_000, 40, 70), refill("b", "full", 10_520, 40, 72)]);

    expect(values.get("b")).toEqual({ validUnits: 520, validFuelVolume: 40, validPeriodCost: 72 });
  });
});
