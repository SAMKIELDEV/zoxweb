"use client";

import { usePathname } from "next/navigation";
import { useAccount } from "./useAccount";

/** The pages that show the balance themselves. Purchase pages belong to Billing. */
const SHOWS_BALANCE = /^\/dashboard(\/billing(\/.*)?)?$/;

/**
 * The balance at the end of the menu's Billing row, so it is in sight on
 * every page that does not already show it. Undefined on those that do,
 * while the account loads, and with no WhatsApp number linked.
 */
export function useNavCredits(): number | undefined {
  const pathname = usePathname();
  const { snapshot } = useAccount();
  return snapshot?.linked && !SHOWS_BALANCE.test(pathname) ? snapshot.wallet.credits : undefined;
}
