/**
 * The arithmetic behind the Usage page: adding up the all-time totals the
 * backend sends and shaping them into the rows of the breakdown. Nothing
 * here touches React, so each function can be tested by itself.
 */

import type { UsageDay, UsageTotal, UsageToolTotal } from "./api/types";
import { usageKind, type UsageKind } from "./usageCharts";

/** Anything with a type, a request count and a credit count: all-time totals or one period's. */
type UsageCount = Pick<UsageTotal, "action_type"> & { requests: number | string; credits: number | string };
import { actionLabel } from "./format";

/** The two all-time figures at the top of Usage. */
export interface UsageSums {
  credits: number;
  requests: number;
}

/** One row of the breakdown: a kind of request, or every unnamed kind together as "Other". */
export interface UsageRow {
  /** Plain name from actionLabel. Unique within a breakdown, so it also works as a key. */
  label: string;
  requests: number;
  credits: number;
  /** Which of the charts' kinds it belongs to, so its row wears that kind's color. */
  kind: UsageKind;
}

/**
 * Counts arrive as numbers and Postgres bigints as strings. Anything that
 * is not a finite, non-negative number counts as 0.
 */
function toCount(value: number | string): number {
  const parsed = typeof value === "string" ? Number(value) : value;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

/**
 * Adds up the backend's per-type totals into credits used and requests
 * made. An empty list gives 0 for both.
 */
export function sumUsage(usage: UsageCount[]): UsageSums {
  let credits = 0;
  let requests = 0;
  for (const item of usage) {
    credits += toCount(item.credits);
    requests += toCount(item.requests);
  }
  return { credits, requests };
}

/** With fewer requests than this, an average says little about the next one. */
const ENOUGH_REQUESTS = 5;

/**
 * How many more requests a number of credits pays for, going by what this
 * person's own have cost so far. Null when there is too little to go by.
 */
export function requestsLike(credits: number, usage: UsageCount[]): number | null {
  const used = sumUsage(usage);
  if (used.requests < ENOUGH_REQUESTS || used.credits === 0) return null;
  return Math.floor((credits * used.requests) / used.credits) || null;
}

/**
 * The rows of the breakdown. Types the dashboard has no name for are merged
 * into one "Other" row. Rows are ordered by credits used (most first), then
 * by requests (most first), then by name.
 */
export function usageRows(usage: (UsageTotal | UsageToolTotal)[]): UsageRow[] {
  const byLabel = new Map<string, UsageCount[]>();
  for (const item of usage) {
    const label = actionLabel(item.action_type);
    byLabel.set(label, [...(byLabel.get(label) ?? []), item]);
  }

  return Array.from(byLabel, ([label, items]) => {
    const { credits, requests } = sumUsage(items);
    return { label, requests, credits, kind: usageKind(items[0].action_type) };
  }).sort((a, b) => b.credits - a.credits || b.requests - a.requests || a.label.localeCompare(b.label, "en"));
}

// ---------------------------------------------------------------------------
// The daily charts
// ---------------------------------------------------------------------------


/** A chart day ("2026-11-18") as a date at UTC midnight, so formatting never shifts it a day. */
function dayDate(date: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  return match ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))) : null;
}

const shortDay = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const weekdayDay = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

/** "Nov 18". */
export function formatDay(date: string): string {
  const parsed = dayDate(date);
  return parsed ? shortDay.format(parsed) : date;
}

/** "Wed, Nov 18". */
export function formatDayShort(date: string): string {
  const parsed = dayDate(date);
  return parsed ? weekdayDay.format(parsed) : date;
}

/** Credits and requests over the whole period. */
export function sumDays(days: UsageDay[]): UsageSums {
  let credits = 0;
  let requests = 0;
  for (const day of days) {
    credits += toCount(day.credits);
    requests += toCount(day.requests);
  }
  return { credits, requests };
}

