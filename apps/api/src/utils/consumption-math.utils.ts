export function calculateBaseConsumption(
  volumeLiters: number,
  trackedUnits: number,
  isHourly: boolean,
): number {
  if (trackedUnits <= 0) return 0; // Standardized division-by-zero protection
  return isHourly
    ? volumeLiters / trackedUnits
    : (volumeLiters / trackedUnits) * 100;
}

export function calculateLifetimeFuel(
  currentFuel: number,
  addedFuel: number,
): number {
  return currentFuel + addedFuel;
}
