import type { SubscriptionFeature } from "./subscription.types";

/**
 * Type guard to check if a feature is a BooleanFeature
 */
export function isBooleanFeature(
  feature: SubscriptionFeature,
): feature is Extract<SubscriptionFeature, { type: "boolean" }> {
  return feature.type === "boolean";
}

/**
 * Type guard to check if a feature is a LimitFeature
 */
export function isLimitFeature(
  feature: SubscriptionFeature,
): feature is Extract<SubscriptionFeature, { type: "limit" }> {
  return feature.type === "limit";
}

/**
 * Type guard to check if a feature is a TextFeature
 */
export function isTextFeature(
  feature: SubscriptionFeature,
): feature is Extract<SubscriptionFeature, { type: "text" }> {
  return feature.type === "text";
}

/**
 * Format bytes to human-readable string
 */
export function formatBytes(bytes: number): string {
  if (bytes === -1) return "Unlimited";
  if (bytes === 0) return "0 B";

  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

/**
 * Format vehicle limit to human-readable string
 */
export function formatVehicleLimit(limit: number): string {
  if (limit === -1) return "Unlimited";
  return `${limit} ${limit === 1 ? "vehicle" : "vehicles"}`;
}

/**
 * Check if a plan has unlimited storage
 */
export function hasUnlimitedStorage(value: number): boolean {
  return value === -1;
}

/**
 * Check if a plan has unlimited vehicles
 */
export function hasUnlimitedVehicles(maxVehicles: number): boolean {
  return maxVehicles === -1;
}

/**
 * Format price in cents to display string
 */
export function formatPrice(
  priceCents: number,
  currency: string = "EUR",
): string {
  const amount = priceCents / 100;

  const formatter = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return formatter.format(amount);
}

/**
 * Get display name for billing interval
 */
export function formatInterval(interval: string): string {
  const intervals: Record<string, string> = {
    MONTH: "month",
    YEAR: "year",
    WEEK: "week",
    DAY: "day",
  };

  return intervals[interval] || interval.toLowerCase();
}

/**
 * Parse features JSON safely
 */
export function parseFeatures(featuresJson: unknown): SubscriptionFeature[] {
  if (!featuresJson) return [];

  try {
    if (Array.isArray(featuresJson)) {
      return featuresJson as SubscriptionFeature[];
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Calculate annual price from monthly price
 */
export function calculateAnnualPrice(
  monthlyPriceCents: number,
  discount: number = 0,
): number {
  const annualPrice = monthlyPriceCents * 12;
  return Math.round(annualPrice * (1 - discount));
}

/**
 * Calculate annual savings
 */
export function calculateAnnualSavings(
  monthlyPriceCents: number,
  discount: number = 0.15,
): number {
  const monthlyAnnualTotal = monthlyPriceCents * 12;
  const discountedAnnualTotal = calculateAnnualPrice(
    monthlyPriceCents,
    discount,
  );
  return monthlyAnnualTotal - discountedAnnualTotal;
}
