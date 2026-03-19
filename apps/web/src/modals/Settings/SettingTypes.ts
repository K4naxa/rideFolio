import type { IconProps } from "@/components/icons/Icon.vue";

export interface SettingTab {
  id: string;
  label: string;
  description: string;
  icon: IconProps["name"];
}
export const settingTabs: SettingTab[] = [
  {
    id: "preferences",
    label: "Preferences",
    description: "Units, currency & display",
    icon: "preferences",
  },
  {
    id: "account",
    label: "Account",
    description: "Profile, email & password",
    icon: "user",
  },
  {
    id: "sessions",
    label: "Sessions",
    description: "Devices & active logins",
    icon: "key",
  },
  {
    id: "storage",
    icon: "database",
    label: "Cloud Storage",
    description: "Usage & plan limits",
  },
] as const;
