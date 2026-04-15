import { type MediaAsset } from "../file";

export type FeedbackStatus = "PENDING" | "REVIEWED" | "RESOLVED" | "CLOSED";

export type Feedback = {
  id: string;
  userId: string;
  message: string;
  status: FeedbackStatus;
  createdAt: Date;
  files?: MediaAsset[];
};
