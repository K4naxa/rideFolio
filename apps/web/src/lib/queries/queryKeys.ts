import type { CompletedTodoQuery, ConsumptionChartFilterInput } from "@repo/validation";

export const queryKeys = {
  // ============ VEHICLES DOMAIN ============
  vehicles: {
    all: ["vehicles"] as const,
    byId: (vehicleId: string) => ["vehicles", "id", vehicleId] as const,
    detailsForVehicle: (vehicleId: string) => ["vehicles", "details", vehicleId] as const,

    // Vehicle sub-resources (nested under vehicle entity)
    refills: (vehicleId: string) => ["vehicles", "details", vehicleId, "refills"] as const,
    maintenances: (vehicleId: string) =>
      ["vehicles", "details", vehicleId, "maintenances"] as const,

    consumptionCharts: (vehicleId: string) =>
      ["vehicles", "details", vehicleId, "consumption-chart"] as const,
    consumptionChart: (vehicleId: string, filter: ConsumptionChartFilterInput) =>
      ["vehicles", "details", vehicleId, "consumption-chart", { filter }] as const,
  },

  // ============ GROUPS DOMAIN ============
  groups: {
    all: ["groups"] as const,
    lists: () => ["groups", "list"] as const,
    detail: (groupId: string) => ["groups", "detail", groupId] as const,
  },

  // ============ TIMELINES DOMAIN (Cross-cutting) ============
  timelines: {
    all: ["timelines"] as const,
    filtered: (query: object) => ["timelines", "filtered", query] as const,
    facets: (query: object) => ["timelines", "facets", query] as const,
  },

  refills: {
    byId: (refillId: string) => ["refills", "id", refillId] as const,
  },

  // ============ TODOS DOMAIN ============
  todos: {
    all: ["todos"] as const,
    active: ["todos", "active"] as const,
    // `completed` is a prefix, not a key — invalidating it covers every filtered variant.
    completedPrefix: ["todos", "completed"] as const,
    completedFiltered: (query: CompletedTodoQuery) => ["todos", "completed", query] as const,
    byId: (todoId: string) => ["todos", "id", todoId] as const,
  },

  // ============ NOTES DOMAIN ============
  notes: {
    all: ["notes"] as const,
    byId: (noteId: string) => ["notes", "id", noteId] as const,
    byVehicle: (vehicleId: string) => ["notes", "vehicle", vehicleId] as const,
    editable: (noteId: string) => ["notes", "editable", noteId] as const,
  },

  // ============ MAINTENANCE DOMAIN ============
  maintenances: {
    partCategories: (vehicleType?: string) =>
      ["maintenances", "part-categories", { vehicleType }] as const,
    types: () => ["maintenances", "types"] as const,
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
};
