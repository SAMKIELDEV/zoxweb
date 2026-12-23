import type { Icon } from "@phosphor-icons/react";
import { ChartBar, GearSix, Gift, House, Question, Wallet } from "@phosphor-icons/react/dist/ssr";

export interface NavItem {
  href: string;
  label: string;
  icon: Icon;
}

/** Billing's row also shows the balance. */
export const BILLING_ITEM: NavItem = { href: "/dashboard/billing", label: "Billing", icon: Wallet };

/** The pages in the body of the nav, in order. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: House },
  { href: "/dashboard/usage", label: "Usage", icon: ChartBar },
  BILLING_ITEM,
  { href: "/dashboard/referrals", label: "Referrals", icon: Gift },
];

/**
 * Help and Settings sit at the foot of the nav, above the theme and Sign
 * out (DESIGN.md, "Dashboard shell"). Privacy & data is a page of Settings
 * (/dashboard/settings/privacy), so Settings stays marked while it is open.
 */
export const HELP_ITEM: NavItem = { href: "/dashboard/help", label: "Help", icon: Question };
export const SETTINGS_ITEM: NavItem = { href: "/dashboard/settings", label: "Settings", icon: GearSix };
export const FOOT_ITEMS: NavItem[] = [HELP_ITEM, SETTINGS_ITEM];

/** Home matches exactly; the others also match their sub-pages. */
export function isActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Icon size in the nav rows. Phosphor, regular weight (DESIGN.md section 6). */
export const NAV_ICON_SIZE = 20;

/** Stroke for the Lucide icons the public pages still use, until they move to Phosphor. */
export const ICON_STROKE = 1.6;
