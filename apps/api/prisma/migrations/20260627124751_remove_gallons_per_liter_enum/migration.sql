-- Remap any rows using the invalid enum value (text cast avoids enum validation)
UPDATE "User"
SET "consumptionUnitCode_distance" = 'LITERS_PER_100KM'::"DistanceConsumptionType"
WHERE "consumptionUnitCode_distance"::text = 'GALLONS_PER_LITER';

ALTER TYPE "DistanceConsumptionType" RENAME TO "DistanceConsumptionType_old";

CREATE TYPE "DistanceConsumptionType" AS ENUM (
  'KILOMETERS_PER_LITER',
  'LITERS_PER_100KM',
  'MILES_PER_LITER',
  'GALLONS_PER_100_MILES',
  'MILES_PER_GALLON',
  'KILOMETERS_PER_GALLON'
);

ALTER TABLE "User"
    ALTER COLUMN "consumptionUnitCode_distance" DROP DEFAULT;

ALTER TABLE "User"
ALTER COLUMN "consumptionUnitCode_distance"
  TYPE "DistanceConsumptionType"
  USING "consumptionUnitCode_distance"::text::"DistanceConsumptionType";

ALTER TABLE "User"
    ALTER COLUMN "consumptionUnitCode_distance"
        SET DEFAULT 'LITERS_PER_100KM'::"DistanceConsumptionType";

DROP TYPE "DistanceConsumptionType_old";