import type { BadgeProps } from "@nuxt/ui";
import type { FeedbackStatus } from "@repo/validation";

type TriageAction = { label: string; to: FeedbackStatus };

/*
  Everything the view shows per status, in one place.

  One hue per status, and the label always rides along, so colour is never the
  only cue. The 500 shades of warning fail AA as text on white, so light mode
  uses 700 (same fix as the Unverified tag in AdminUserIdentity).

  The primary action is always the next step in the workflow. Resolved and
  closed are final, so Reopen is their only way back.
*/
export const FEEDBACK_STATUS: Record<
  FeedbackStatus,
  {
    label: string;
    color: BadgeProps["color"];
    class?: string;
    /** Finishes "Mikko's feedback …" after an action. */
    verb: string;
    secondary: TriageAction[];
    primary: TriageAction;
  }
> = {
  PENDING: {
    label: "Pending",
    color: "warning",
    class: "text-warning-700 dark:text-warning",
    verb: "moved to pending",
    secondary: [
      { label: "Close", to: "CLOSED" },
      { label: "Resolve", to: "RESOLVED" },
    ],
    primary: { label: "Mark reviewed", to: "REVIEWED" },
  },
  REVIEWED: {
    label: "Reviewed",
    color: "secondary",
    verb: "marked reviewed",
    secondary: [
      { label: "Close", to: "CLOSED" },
      { label: "Back to pending", to: "PENDING" },
    ],
    primary: { label: "Resolve", to: "RESOLVED" },
  },
  RESOLVED: {
    label: "Resolved",
    color: "success",
    verb: "resolved",
    secondary: [],
    primary: { label: "Reopen", to: "PENDING" },
  },
  CLOSED: {
    label: "Closed",
    color: "neutral",
    verb: "closed",
    secondary: [],
    primary: { label: "Reopen", to: "PENDING" },
  },
};
