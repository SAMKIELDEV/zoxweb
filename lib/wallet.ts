/**
 * The arithmetic behind the wallet: what the balance is made of, when the
 * free credits come back, and what today's went on. Home and Billing share
 * it. Nothing here touches React.
 */

import type { Activity, Wallet } from "./api/types";
import { parseTimestamp } from "./format";
import { FREE_DAILY_CREDITS } from "./pricing";
import { USAGE_KINDS, usageKind, type UsageKind } from "./usageCharts";

const DAY_MS = 86_400_000;

/**
 * At this many credits or fewer, Top up is the page's main button. The
 * backend has no such threshold: it only moves the emphasis.
 */
export const LOW_BALANCE_CREDITS = 10;

/** The backend sends this many of the newest requests, and has no further pages. */
export const RECENT_LIMIT = 20;

/** Free credits are replaced, not stacked, 24 hours after the last grant. */
export function nextFreeRefill(wallet: Wallet): Date | null {
  const last = parseTimestamp(wallet.last_free_grant_at);
  return last ? new Date(last.getTime() + DAY_MS) : null;
}

/**
 * How the balance splits: today's free credits, and the credits that carry
 * over. Those are bought credits and invite bonuses together: the wallet
 * keeps them as one number, so no line may call them "purchased".
 */
export function splitBalance(wallet: Wallet): { free: number; permanent: number } {
  const free = Math.min(wallet.free_credits, wallet.credits);
  return { free: Math.max(0, free), permanent: Math.max(0, wallet.credits - free) };
}

const unexplained = (count: number): UsageKind[] => Array.from({ length: count }, () => "other");

/**
 * Today's free credits that are gone: one entry for each, in the order they
 * went, by the kind of request they went on. Free credits are always spent
 * before any others, so the first credits used since the refill are the
 * free ones.
 *
 * What the list cannot explain is "other", never guessed. The backend sends
 * only its newest requests, so on a busy day the first ones since the
 * refill can be missing:
 * - with free credits left, everything since the refill was paid with them,
 *   so the missing part came first and the rest is known;
 * - with none left, nothing says which requests took them, so all are "other".
 * When the list does reach back to the refill, what is missing is the
 * newest: credits are taken a moment before their request is listed.
 */
export function spentFreeCredits(wallet: Wallet, recent: Activity[]): UsageKind[] {
  const left = Math.min(splitBalance(wallet).free, FREE_DAILY_CREDITS);
  const used = FREE_DAILY_CREDITS - left;
  const refilled = parseTimestamp(wallet.last_free_grant_at)?.getTime();
  if (used === 0 || refilled === undefined) return unexplained(used);

  const since = recent.filter((item) => (parseTimestamp(item.created_at)?.getTime() ?? 0) >= refilled);
  const complete = recent.length < RECENT_LIMIT || since.length < recent.length;
  if (!complete && left === 0) return unexplained(used);

  // The list is newest first.
  const credits = since.reverse().flatMap((item) => Array.from({ length: item.credits_charged }, () => usageKind(item.action_type)));
  if (complete) return [...credits.slice(0, used), ...unexplained(Math.max(0, used - credits.length))];
  return [...unexplained(Math.max(0, used - credits.length)), ...credits.slice(-used)];
}

/** Short enough to sit in one line under the marks. */
const SHORT_NAME: Record<UsageKind, string> = { chat: "Chat", media: "Files", search: "Search", other: "Other" };

/** "Chat 4, Search 4", the most used first. Empty when nothing says what they went on. */
export function spentSummary(spent: UsageKind[]): string {
  const counts = USAGE_KINDS.map(({ kind }) => ({ kind, count: spent.filter((item) => item === kind).length })).filter(({ count }) => count > 0);
  if (counts.every(({ kind }) => kind === "other")) return "";
  return counts
    .sort((a, b) => b.count - a.count)
    .map(({ kind, count }) => `${SHORT_NAME[kind]} ${count}`)
    .join(", ");
}
