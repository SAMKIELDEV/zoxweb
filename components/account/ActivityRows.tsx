"use client";

import { motion, useReducedMotion } from "motion/react";
import { Skeleton } from "@/components/ui/Skeleton";
import { withKeys } from "@/lib/activity";
import type { Activity } from "@/lib/api/types";
import { actionLabel, creditCount, formatWhen, isoTimestamp } from "@/lib/format";
import { duration, ease, listStagger, reducedFade } from "@/lib/motion";

/**
 * The parts of a row: a name on the left, a detail beside it (under it on
 * phones), and a figure in a fixed-width column on the right. The list of
 * friends on Referrals uses the same parts. Change them here and both follow.
 */
export const rowLine = "flex items-baseline justify-between gap-4";
export const rowLead = "flex min-w-0 flex-1 flex-col gap-1 md:flex-row md:items-baseline md:justify-between md:gap-4";
export const rowName = "text-base text-ink";
export const rowDetail = "text-sm tabular-nums text-ink-2";
/** This list stands in a narrow column, so its rows keep the detail under the name at every width. */
const lead = "flex min-w-0 flex-1 flex-col gap-1";

/**
 * What Zox did and what it cost, one row per event, newest first, on
 * Usage. Rows are separated by hairlines only. Home has its own list, under
 * the days (components/home/RecentActivity.tsx).
 */
export function ActivityRows({ items }: { items: Activity[] }) {
  const reduced = useReducedMotion();
  const row = {
    hidden: { opacity: 0, y: reduced ? 0 : 6 },
    shown: { opacity: 1, y: 0, transition: reduced ? reducedFade : { duration: duration.base, ease } },
  };

  return (
    // role="list": Safari drops list semantics from a list with no markers.
    <motion.ul
      role="list"
      initial="hidden"
      animate="shown"
      variants={{ shown: { transition: { staggerChildren: reduced ? 0 : listStagger } } }}
      className="divide-y divide-line border-y border-line"
    >
      {withKeys(items).map(({ key, item }) => (
        <motion.li key={key} variants={row} className={`${rowLine} py-4`}>
          <div className={lead}>
            <span className={rowName}>{actionLabel(item.action_type)}</span>
            <time dateTime={isoTimestamp(item.created_at)} className={rowDetail}>
              {formatWhen(item.created_at)}
            </time>
          </div>
          <span className="w-24 shrink-0 text-right text-sm tabular-nums text-ink">{creditCount(item.credits_charged)}</span>
        </motion.li>
      ))}
    </motion.ul>
  );
}

/**
 * Loading placeholder. Each row is laid out like a real one and each bar
 * is one line of the text it stands for, so a row is the same height as
 * the real thing at every width.
 */
export function ActivityRowsSkeleton({ rows }: { rows: number }) {
  return (
    <ul aria-hidden="true" className="divide-y divide-line border-y border-line">
      {Array.from({ length: rows }, (_, index) => (
        <li key={index} className="flex items-center justify-between gap-4 py-4">
          <div className={lead}>
            <Skeleton className="h-lh w-32 text-base" />
            <Skeleton className="h-lh w-28 text-sm" />
          </div>
          <Skeleton className="h-lh w-20 shrink-0 text-sm" />
        </li>
      ))}
    </ul>
  );
}
