import { type Measurement } from "../core";
import { type UserSummary } from "../user";

export type TodoDueOdometer = Measurement & {
  overdue: boolean;
  remaining: number | null;
};

export type TodoDueDate = {
  date: Date;
  overdue: boolean;
};

export type Todo = {
  id: string;
  title: string;
  description: string | null;
  vehicleId: string;
  isCompleted: boolean;
  dueDate: TodoDueDate | null;
  dueOdometer: TodoDueOdometer | null;
  createdData: {
    user: UserSummary | null;
    date: Date;
  };
  completedData: {
    user: UserSummary | null;
    odometer: Measurement;
    date: Date | null;
  } | null;
};
