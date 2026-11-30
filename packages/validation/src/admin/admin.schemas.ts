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
