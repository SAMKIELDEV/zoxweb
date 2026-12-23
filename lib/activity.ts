/** The list of requests, shaped for the page. Nothing here touches React. */

import type { Activity } from "./api/types";
import { formatDayName, parseTimestamp } from "./format";

export interface KeyedActivity {
  key: string;
  item: Activity;
}

/**
 * Stable keys, so a new request arriving at the top moves in alone and the
 * rows already on screen stay put. The backend sends no id, so the key is
 * built from the row itself, numbered when two rows are identical.
 */
export function withKeys(items: Activity[]): KeyedActivity[] {
  const seen = new Map<string, number>();
  return items.map((item) => {
    const base = `${item.created_at}|${item.action_type}|${item.tokens_used}|${item.credits_charged}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return { key: `${base}|${count}`, item };
  });
}

/**
 * The page's clock, never behind the newest request. It ticks once a
 * minute, and a computer's own can be slow; a request that has come in was
 * still made today, and just now.
 */
export function clockFor(items: Activity[], now: Date): Date {
  const newest = parseTimestamp(items[0]?.created_at);
  return newest && newest > now ? newest : now;
}

export interface ActivityDay {
  /** The day itself, so a day keeps its place on the page when midnight turns "Today" into "Yesterday". */
  key: string;
  label: string;
  items: KeyedActivity[];
}

/** The rows under the day they happened on, in the reader's time zone. Order is kept, so newest first in, newest first out. */
export function activityDays(items: Activity[], now: Date): ActivityDay[] {
  const days: ActivityDay[] = [];
  for (const row of withKeys(items)) {
    const date = parseTimestamp(row.item.created_at);
    const key = date ? `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}` : "unknown";
    const last = days.at(-1);
    if (last?.key === key) last.items.push(row);
    else days.push({ key, label: date ? formatDayName(date, now) : "Earlier", items: [row] });
  }
  return days;
}
