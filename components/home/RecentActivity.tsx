"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { KindDot } from "@/components/usage/kinds";
import { activityDays, withKeys } from "@/lib/activity";
import type { Activity } from "@/lib/api/types";
import { actionLabel, creditCount, formatClock, isoTimestamp } from "@/lib/format";
import { duration, ease } from "@/lib/motion";
import { usageKind } from "@/lib/usageCharts";
import { BlockHead } from "./BlockHead";

const HEADING_ID = "recent-activity-heading";

/** How many requests Home shows. Usage lists more, up to the 20 the backend returns. */
const HOME_ROWS = 7;

/** Zoomed in on a phone, the time and the credits go under the name together. */
const rowLine = "flex flex-wrap items-center gap-x-3 py-2.5";
const dayHeading = "mb-2 font-sans text-sm font-medium tracking-normal text-ink-2";

/** Something new makes its own room, and what leaves gives its room back. */
const fold = {
  initial: { height: 0, opacity: 0 },
  animate: { height: "auto", opacity: 1 },
  exit: { height: 0, opacity: 0 },
} as const;

/**
 * The newest requests, under the day they were made. When Zox answers one
 * while the page is open, its row opens at the top, lit for a moment, and
 * the last row folds away; the rest glide down. Nothing else moves.
 */
export function RecentActivity({ items, now }: { items: Activity[]; now: Date }) {
  const transition = useReducedMotion() ? { duration: 0 } : { duration: duration.base, ease };
  const shown = items.slice(0, HOME_ROWS);
  // The rows this visit began with. Any other came in while the page was open.
  const [first] = useState(() => new Set(withKeys(items).map(({ key }) => key)));

  return (
    <section aria-labelledby={HEADING_ID} className="min-w-0">
      <BlockHead id={HEADING_ID} title="Recent activity" href="/dashboard/usage#usage-activity-heading" link="View all" />
      <AnimatePresence initial={false}>
        {activityDays(shown, now).map((day) => (
          <motion.div key={day.key} {...fold} transition={transition} className="overflow-y-clip pb-5 last:pb-0">
            <h3 className={dayHeading}>{day.label}</h3>
            {/* role="list": Safari drops list semantics from a list with no markers. */}
            <ul role="list" className="border-t border-line">
              <AnimatePresence initial={false}>
                {day.items.map(({ key, item }) => (
                  <motion.li key={key} {...fold} transition={transition} className="relative isolate overflow-y-clip border-b border-line">
                    {first.has(key) ? null : (
                      <span aria-hidden="true" className="absolute inset-y-0 -inset-x-3 -z-1 animate-glow rounded-sm bg-wash opacity-0" />
                    )}
                    <div className={rowLine}>
                      <KindDot kind={usageKind(item.action_type)} />
                      <span className="flex-1 text-base text-ink">{actionLabel(item.action_type)}</span>
                      <span className="ml-auto flex items-center gap-3 text-sm whitespace-nowrap tabular-nums">
                        <time dateTime={isoTimestamp(item.created_at)} className="text-ink-2">
                          {formatClock(item.created_at, now)}
                        </time>
                        <span className="min-w-16 text-right text-ink">{creditCount(item.credits_charged)}</span>
                      </span>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </motion.div>
        ))}
      </AnimatePresence>
    </section>
  );
}

/** Loading placeholder: the heading, a day, and the rows, each as tall as a real one. */
export function RecentActivitySkeleton() {
  return (
    <div aria-hidden="true" className="min-w-0">
      <Skeleton className="mb-3.5 h-lh w-40 text-lg" />
      <Skeleton className="mb-2 h-lh w-14 text-sm" />
      <ul className="border-t border-line">
        {Array.from({ length: HOME_ROWS }, (_, index) => (
          <li key={index} className={`${rowLine} border-b border-line`}>
            <Skeleton className="h-lh w-32 text-base" />
            <Skeleton className="ml-auto h-lh w-32 text-sm" />
          </li>
        ))}
      </ul>
    </div>
  );
}
