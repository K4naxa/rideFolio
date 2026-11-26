import type { RouteRecordRaw, RouteRecordSingleView } from "vue-router";
import type { IconProps } from "@/components/icons/Icon.vue";

type RouteComponent = RouteRecordSingleView["component"];

/** A form opened from a section, e.g. "Change password" from Sign-in & security. */
export interface SettingsForm {
  name: string;
  /** Path under its section's path. */
  path: string;
  component: RouteComponent;
}

export interface SettingsSection {
  /** Route name, and the key everything else looks the section up by. */
  name: string;
  /** Path under `/settings`. */
  path: string;
  label: string;
  /** Second line on the mobile index. */
  description: string;
  icon: IconProps["name"];
  component: RouteComponent;
  forms?: SettingsForm[];
}

export interface SettingsGroup {
  id: string;
  label: string;
  sections: SettingsSection[];
}

/*
  The one list behind the settings routes, the desktop sidebar and the mobile
  index, so a section is added in one place.

  Account is who you are and what you pay for; Preferences is how the app
  behaves for you. Billing joins the Plan section; Notifications and a Data &
  privacy group (export, delete account) slot in here when they exist —
  unbuilt sections stay out.
*/
export const settingsGroups: SettingsGroup[] = [
  {
    id: "account",
    label: "Account",
    sections: [
      {
        name: "SettingsProfile",
        path: "profile",
        label: "Profile",
        description: "Avatar & name",
        icon: "user",
        component: () => import("@/modals/Settings/tabs/accountTab/ProfileTab.vue"),
        forms: [
          {
            name: "SettingsUsername",
            path: "username",
            component: () => import("@/features/settings/forms/UsernameFormView.vue"),
          },
        ],
      },
      {
        name: "SettingsSecurity",
        path: "security",
        label: "Sign-in & security",
        description: "Email, password, linked accounts & sessions",
        icon: "shieldCheck",
        component: () => import("@/modals/Settings/tabs/accountTab/SignInSecurityTab.vue"),
        forms: [
          {
            name: "SettingsEmail",
            path: "email",
            component: () => import("@/features/settings/forms/EmailFormView.vue"),
          },
          {
            name: "SettingsPassword",
            path: "password",
            component: () => import("@/features/settings/forms/PasswordFormView.vue"),
          },
        ],
      },
      {
        name: "SettingsPlan",
        path: "plan",
        label: "Plan",
        description: "Your plan & promo codes",
        icon: "billing",
        component: () => import("@/modals/Settings/tabs/accountTab/PlanTab.vue"),
        forms: [
          {
            name: "SettingsRedeemCode",
            path: "redeem",
            component: () => import("@/features/settings/forms/RedeemCodeFormView.vue"),
          },
        ],
      },
      {
        name: "SettingsUsage",
        path: "usage",
        label: "Usage",
        description: "Vehicles & file storage",
        icon: "database",
        component: () => import("@/modals/Settings/tabs/accountTab/UsageTab.vue"),
      },
    ],
  },
  {
    id: "preferences",
    label: "Preferences",
    sections: [
      {
        name: "SettingsUnits",
        path: "units",
        label: "Units & region",
        description: "Units, currency & formats",
        icon: "preferences",
        component: () => import("@/modals/Settings/tabs/UnitsTab.vue"),
      },
      {
        name: "SettingsAppearance",
        path: "appearance",
        label: "Appearance",
        description: "Theme for this device",
        icon: "lightMode",
        component: () => import("@/modals/Settings/tabs/AppearanceTab.vue"),
      },
    ],
  },
];

export const settingsSections = settingsGroups.flatMap((group) => group.sections);

/** The section for a route name: the section's own route, or one of its forms. */
export function findSettingsSection(name: unknown): SettingsSection | undefined {
  return settingsSections.find((section) => section.name === name || section.forms?.some((form) => form.name === name));
}

/*
  A form route renders two views: its section as `default` and the form as
  `form`. Desktop shows both, the form as a dialog over the section it came
  from; mobile shows only the form, as a page of its own. The section stays
  the same component across the two routes, so Vue keeps its instance.
*/
export const settingsChildRoutes: RouteRecordRaw[] = settingsSections.flatMap((section) => [
  { name: section.name, path: section.path, component: section.component },
  ...(section.forms ?? []).map((form) => ({
    name: form.name,
    path: `${section.path}/${form.path}`,
    components: { default: section.component, form: form.component },
  })),
]);
