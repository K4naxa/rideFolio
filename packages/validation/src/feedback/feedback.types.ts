export type FeedbackType = "FEATURE_REQUEST" | "BUG_REPORT" | "GENERAL";

export type FeedbackStatus = "PENDING" | "REVIEWED" | "RESOLVED" | "CLOSED";

export type Feedback = {
  id: string;
  userId: string;
  type: FeedbackType;
  title: string;
  message: string;
  images: string[] | null;
  status: FeedbackStatus;
  createdAt: Date;
};
