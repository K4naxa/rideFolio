import { z } from "zod";

export const adminUserSorts = ["name", "createdAt", "lastActiveAt", "vehicles"] as const;

export const adminUserListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  plan: z.string().trim().max(32).optional(),
  sort: z.enum(adminUserSorts).default("lastActiveAt"),
  dir: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(50).default(25),
});

export type AdminUserSort = (typeof adminUserSorts)[number];
export type AdminUserListQuery = z.infer<typeof adminUserListQuerySchema>;

/*
  Ban lengths an admin can pick. Better Auth takes the length in seconds;
  `null` is permanent (no expiry).
*/
export const adminBanDurations = ["1d", "7d", "30d", "permanent"] as const;
export type AdminBanDuration = (typeof adminBanDurations)[number];

export const ADMIN_BAN_DURATIONS: Record<AdminBanDuration, { label: string; seconds: number | null }> = {
  "1d": { label: "1 day", seconds: 60 * 60 * 24 },
  "7d": { label: "7 days", seconds: 60 * 60 * 24 * 7 },
  "30d": { label: "30 days", seconds: 60 * 60 * 24 * 30 },
  permanent: { label: "Permanent", seconds: null },
};

export const adminBanUserSchema = z.object({
  duration: z.enum(adminBanDurations),
  // Admin-only: the banned user sees Better Auth's generic message, never this.
  reason: z.string().trim().min(3, "Add a short reason").max(500),
});

export const adminGrantBenefitSchema = z.object({
  campaignId: z.string({ error: "Pick a benefit" }).min(1, "Pick a benefit").max(64),
});

export type AdminBanUserInput = z.infer<typeof adminBanUserSchema>;
export type AdminGrantBenefitInput = z.infer<typeof adminGrantBenefitSchema>;
