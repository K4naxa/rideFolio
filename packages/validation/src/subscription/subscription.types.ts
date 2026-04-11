/**
 * Subscription Plan (active plan data for user)
 */
export type ActiveSubscriptionPlan = {
  id: string;
  code: string;
  name: string;
  nameKey: string;
  maxFileStorageBytes: number; // Use -1 for Unlimited.
  maxVehicles: number; // Use -1 for Unlimited.
  priceCents: number;
};

/**
 * Subscription Plan Feature Types
 */
export type FeatureType = "boolean" | "limit" | "text";

/**
 * Base feature properties shared across all types
 */
interface BaseFeature {
  key: string; // Unique identifier (e.g., 'file_uploads', 'vehicle_limit')
  nameKey: string; // i18n key for future (e.g., 'subscription.features.file_uploads')
  name: string; // Display name NOW (e.g., 'File uploads')
  highlight?: boolean; // Highlight this feature in UI (e.g., bold or badge)
}

/**
 * Boolean feature - Shows checkmark or X
 * Example: "Priority support" ✓ or ✗
 */
export interface BooleanFeature extends BaseFeature {
  type: "boolean";
  included: boolean; // true = checkmark, false = X or hide
}

/**
 * Limit feature - Shows a value
 * Example: "File storage: 5GB" or "Vehicles: 3"
 */
export interface LimitFeature extends BaseFeature {
  type: "limit";
  value: string; // Display value: "5GB", "3 vehicles", "Unlimited"
}

/**
 * Text feature - Custom text display
 * Example: "Everything in Starter, plus:" or "24/7 support"
 */
export interface TextFeature extends BaseFeature {
  type: "text";
  value: string; // Custom text to display
}

/**
 * Discriminated union of all feature types
 */
export type SubscriptionFeature = BooleanFeature | LimitFeature | TextFeature;

/**
 * Public-facing subscription plan (for pricing page)
 */
export type PublicSubscriptionPlan = {
  id: string;
  code: string;
  nameKey: string; // i18n key for future (e.g., 'subscription.plans.starter')
  name: string; // Display name NOW (e.g., 'Starter')
  tagline?: string;
  priceCents: number;
  currency: string;
  interval: string;
  ctaText: string;
  displayOrder: number;
  isRecommended: boolean;
  badge?: string;
  badgeColor?: string;
  features?: SubscriptionFeature[];
  primaryColor?: string;
  accentColor?: string;
  maxFileStorageBytes: number;
  maxVehicles: number;
  fileUploadAllowed: boolean;
};

/**
 * Admin-facing subscription plan (includes all fields)
 */
export type AdminSubscriptionPlan = PublicSubscriptionPlan & {
  isPublic: boolean;
  isActive: boolean;
  stripePriceId?: string;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  _count?: {
    users: number;
    subscriptions: number;
  };
};
