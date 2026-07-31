import type {
  CurrencyCode,
  DistanceConsumptionUnitCode,
  HourConsumptionUnitCode,
  VolumeUnitCode,
} from "../core";

/**
 * Display-formatting choices stored on the user.
 *
 * Split out of `user/` because these are unit-vocabulary concerns, not
 * identity: they change how every domain renders numbers, and they are read
 * far more often than the profile they hang off.
 */
export type UserPreferences = {
  volumeUnit: VolumeUnitCode;
  consumptionUnitCode_distance: DistanceConsumptionUnitCode;
  consumptionUnitCode_hour: HourConsumptionUnitCode;
  currency: CurrencyCode;
};
