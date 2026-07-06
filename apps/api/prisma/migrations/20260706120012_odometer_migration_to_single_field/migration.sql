-- ============================================================
-- STEP 1: EXPAND — add neutral odometer columns (all nullable)
-- ============================================================

ALTER TABLE "Maintenance" ADD COLUMN "odometer" DOUBLE PRECISION;

ALTER TABLE "Refill" ADD COLUMN "odometer" DOUBLE PRECISION;

ALTER TABLE "Todo" ADD COLUMN "dueOdometer" DOUBLE PRECISION,
                    ADD COLUMN "completedAt_odometer" DOUBLE PRECISION;

ALTER TABLE "Vehicle" ADD COLUMN "initialOdometer" DOUBLE PRECISION,
                      ADD COLUMN "odometer" DOUBLE PRECISION,
                      ADD COLUMN "lastRefillOdometer" DOUBLE PRECISION,
                      ADD COLUMN "lifetimeTotalTrackedUnits" DOUBLE PRECISION DEFAULT 0,
                      ADD COLUMN "lifetimeTotalValidUnits" DOUBLE PRECISION DEFAULT 0;

ALTER TABLE "VehicleMonthlyStatistics" ADD COLUMN "monthlyValidUnits" DOUBLE PRECISION NOT NULL DEFAULT 0;



-- ============================================================
-- STEP 2: BACKFILL — derive neutral value from vehicle.odometerType
-- (NOT column nullness — several columns default to 0, not null,
-- so COALESCE would silently pick the wrong side)
-- ============================================================

-- Vehicle (odometerType lives on the row itself, no join needed)
UPDATE "Vehicle"
SET
    "initialOdometer" = CASE WHEN "odometerType" = 'HOUR' THEN "initialOdometer_hour" ELSE "initialOdometer_km" END,
    "odometer" = CASE WHEN "odometerType" = 'HOUR' THEN "odometer_hour" ELSE "odometer_km" END,
    "lastRefillOdometer" = CASE WHEN "odometerType" = 'HOUR' THEN "lastRefillOdometer_hour" ELSE "lastRefillOdometer_km" END,
    "lifetimeTotalTrackedUnits" = CASE WHEN "odometerType" = 'HOUR' THEN "lifetimeTotalTrackedUnits_hour" ELSE "lifetimeTotalTrackedUnits_km" END,
    "lifetimeTotalValidUnits" = CASE WHEN "odometerType" = 'HOUR' THEN "lifetimeTotalValidUnitsForConsumption_hour" ELSE "lifetimeTotalValidUnitsForConsumption_km" END;

-- Refill (join to Vehicle for odometerType)
UPDATE "Refill" r
SET "odometer" = CASE WHEN v."odometerType" = 'HOUR' THEN r."odometer_hour" ELSE r."odometer_km" END
    FROM "Vehicle" v
WHERE r."vehicleId" = v.id;

-- Maintenance (join to Vehicle for odometerType)
UPDATE "Maintenance" m
SET "odometer" = CASE WHEN v."odometerType" = 'HOUR' THEN m."odometer_hour" ELSE m."odometer_km" END
    FROM "Vehicle" v
WHERE m."vehicleId" = v.id;

-- Todo — two separate pairs, both collapse the same way
UPDATE "Todo" t
SET
    "dueOdometer" = CASE WHEN v."odometerType" = 'HOUR' THEN t."dueOdometer_hour" ELSE t."dueOdometer_km" END,
    "completedAt_odometer" = CASE WHEN v."odometerType" = 'HOUR' THEN t."completedAt_hour" ELSE t."completedAt_km" END
    FROM "Vehicle" v
WHERE t."vehicleId" = v.id;

-- VehicleMonthlyStatistics
UPDATE "VehicleMonthlyStatistics" vms
SET "monthlyValidUnits" = CASE
                              WHEN v."odometerType" = 'HOUR' THEN vms."monthlyValidUnitsForConsumption_hour"
                              ELSE vms."monthlyValidUnitsForConsumption_km"
    END
    FROM "Vehicle" v
WHERE vms."vehicleId" = v.id;


-- ============================================================
-- STEP 3: LOCK DOWN — make odometer mandatory on log tables
-- where every row must have a reading (Refill, Maintenance only).
-- Vehicle/Todo stay nullable — see reasoning below.
-- ============================================================

ALTER TABLE "Refill" ALTER COLUMN "odometer" SET NOT NULL;

ALTER TABLE "Maintenance" ALTER COLUMN "odometer" SET NOT NULL;




-- STEP 4: REMOVE OLD FIELDS
ALTER TABLE "Maintenance" DROP COLUMN "odometer_hour",
DROP COLUMN "odometer_km";

ALTER TABLE "Refill" DROP COLUMN "odometer_hour",
DROP COLUMN "odometer_km";

ALTER TABLE "Todo" DROP COLUMN "completedAt_hour",
DROP COLUMN "completedAt_km",
DROP COLUMN "dueOdometer_hour",
DROP COLUMN "dueOdometer_km";

ALTER TABLE "Vehicle" DROP COLUMN "initialOdometer_hour",
DROP COLUMN "initialOdometer_km",
DROP COLUMN "lastRefillOdometer_hour",
DROP COLUMN "lastRefillOdometer_km",
DROP COLUMN "lifetimeTotalTrackedUnits_hour",
DROP COLUMN "lifetimeTotalTrackedUnits_km",
DROP COLUMN "lifetimeTotalValidUnitsForConsumption_hour",
DROP COLUMN "lifetimeTotalValidUnitsForConsumption_km",
DROP COLUMN "odometer_hour",
DROP COLUMN "odometer_km";

ALTER TABLE "VehicleMonthlyStatistics" DROP COLUMN "monthlyValidUnitsForConsumption_hour",
DROP COLUMN "monthlyValidUnitsForConsumption_km";