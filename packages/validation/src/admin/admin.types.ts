import { ImageAsset } from "../file";

export type AdminUserListItem = {
  id: string;
  name: string;
  email: string;
  role: string | null;
  emailVerified: boolean;
  banned: boolean | null;
  image: ImageAsset | null;
  plan: { code: string; name: string };
  createdAt: Date;
  lastActiveAt: Date | null;
  vehicleCount: number;
  /** Refills + services logged in the last 30 days. */
  logs30d: number;
};

export type AdminUserList = {
  items: AdminUserListItem[];
  total: number;
  plans: { code: string; name: string }[];
};
