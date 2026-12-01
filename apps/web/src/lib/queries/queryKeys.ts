import type { AdminUserListQuery, CompletedTodoQuery } from "@repo/validation";

export const queryKeys = {
  vehicles: {
    all: ["vehicles"] as const,
    byId: (vehicleId: string) => ["vehicles", "id", vehicleId] as const,
    detailsForVehicle: (vehicleId: string) => ["vehicles", "details", vehicleId] as const,

    refillSeries: (vehicleId: string) => ["vehicles", "details", vehicleId, "refill-series"] as const,
    // Outside the "vehicles" prefix on purpose: reference data, so invalidating
    // `vehicles.all` after every vehicle mutation must not refetch it.
    types: ["vehicleTypes"] as const,
  },

  groups: {
    all: ["groups"] as const,
    lists: () => ["groups", "list"] as const,
    detail: (groupId: string) => ["groups", "detail", groupId] as const,
  },

  timelines: {
    all: ["timelines"] as const,
  },

  refills: {
    byId: (refillId: string) => ["refills", "id", refillId] as const,
  },

  todos: {
    all: ["todos"] as const,
    active: ["todos", "active"] as const,
    // `completed` is a prefix, not a key — invalidating it covers every filtered variant.
    completedPrefix: ["todos", "completed"] as const,
    completedFiltered: (query: CompletedTodoQuery) => ["todos", "completed", query] as const,
    byId: (todoId: string) => ["todos", "id", todoId] as const,
  },

  notes: {
    all: ["notes"] as const,
    editable: (noteId: string) => ["notes", "editable", noteId] as const,
  },

  services: {
    parts: {
      catalog: ["services", "part-catalog"] as const,
      suggestions: ["services", "part-suggestions"] as const,
    },
    byId: (serviceRecordId: string) => ["serviceRecords", "id", serviceRecordId] as const,
  },

  notification: {
    all: ["notifications"] as const,
  },

  user: {
    basicProfile: ["user", "basic-profile"] as const,
    stats: ["user", "stats"] as const,
    entitlements: ["user", "entitlements"] as const,
    grants: ["user", "grants"] as const,
    upcomingActivity: ["user", "upcoming-activity"] as const,
  },

  admin: {
    users: {
      all: ["admin", "users"] as const,
      list: (query: AdminUserListQuery) => ["admin", "users", "list", query] as const,
      detail: (userId: string) => ["admin", "users", "detail", userId] as const,
      campaigns: (userId: string) => ["admin", "users", "campaigns", userId] as const,
    },
    feedback: {
      all: ["admin", "feedback"] as const,
    },
  },
};
