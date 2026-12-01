import { type MediaAsset } from "../file";

export const FEEDBACK_STATUSES = ["PENDING", "REVIEWED", "RESOLVED", "CLOSED"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export type Feedback = {
  id: string;
  userId: string;
  message: string;
  status: FeedbackStatus;
  createdAt: Date;
  files?: MediaAsset[];
};
