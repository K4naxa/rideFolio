import type { AdminFeedback } from "@repo/validation";

/** A pending text-only report from an ordinary user, sent an hour ago. */
export function buildAdminFeedback(values?: Partial<AdminFeedback>): AdminFeedback {
  const userId = values?.userId ?? values?.user?.id ?? crypto.randomUUID();
  return {
    id: crypto.randomUUID(),
    userId,
    message: "The refill form forgets the station name.",
    status: "PENDING",
    createdAt: new Date(Date.now() - 60 * 60 * 1000),
    files: [],
    user: { id: userId, name: "Test User", email: "test.user@example.com", image: null },
    ...values,
  };
}
