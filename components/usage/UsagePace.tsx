"use client";

import { Skeleton } from "@/components/ui/Skeleton";
import { useScrub } from "@/hooks/useScrub";
import { cn } from "@/lib/cn";
import { creditCount, formatCount } from "@/lib/format";
import { axisTop, endLabelOffsets, stepPath, type Pace } from "@/lib/usageCharts";
import { plotFocus } from "./kinds";

const HEADING_ID = "usage-pace-heading";
/**
 * The plot's height, as `plotHeight` sets it, and how far apart the two
 * names at the ends of the lines are kept: one line of their text. Both in
 * rem, so the names stay beside their lines for someone who reads with a
 * larger text size, which the plot grows with.
 */
const PLOT_REM = 8;
const plotHeight = "h-32";
const NAME_LINE_REM = 1.125;
/** The sentence takes two lines on phones and in the narrow column from 1280px, and a picked day takes one. Both are held, so the plot stays put. */
const sentenceRoom = "min-h-[2lh] sm:min-h-lh xl:min-h-[2lh]";

/**
 * "48 credits more than at this point in the 14 days before." In credits and
 * in neutral words: using more is not bad, and percentages of small totals
 * mislead. "At this point", because the earlier period is counted up to the
 * same time of its last day: today is not over yet.
 */
function comparison(now: number, before: number, shown: string): string {
  const then = `at this point in the ${shown} before.`;
  if (now === before) return `The same as ${then}`;
  return `${creditCount(Math.abs(now - before))} ${now > before ? "more" : "fewer"} than ${then}`;
}

/**
 * The running total of credits against the period before, day by day. Steps
 * and not slopes, because credits go in whole jumps. This period wears ink,
 * not terracotta: terracotta already means chat on this page. The lines are
 * named at their ends, so there is no legend to look up.
 */
export function UsagePace({ pace, shown, drawing }: { pace: Pace; shown: string; drawing: boolean }) {
  const days = pace.now.length;
  const { index, scrub } = useScrub(days);
  const totalNow = pace.now.at(-1) ?? 0;
  const totalBefore = pace.before.at(-1) ?? 0;
  const top = axisTop(Math.max(totalNow, totalBefore));
  const names = endLabelOffsets(pace, top, PLOT_REM, NAME_LINE_REM);
  const at = index ?? days - 1;
  const byDay = `By day ${at + 1}: ${creditCount(pace.now[at] ?? 0)}, ${formatCount(pace.before[at] ?? 0)} before`;
  const line = "absolute left-full ml-2 -translate-y-1/2 text-xs whitespace-nowrap tabular-nums";

  return (
    <section aria-labelledby={HEADING_ID} className="min-w-0">
      <h2 id={HEADING_ID} className="text-lg font-semibold text-ink">
        Your pace
      </h2>
      <p className={cn("mt-1 text-sm tabular-nums text-ink-2", sentenceRoom)}>
        {index === null ? comparison(totalNow, totalBefore, shown) : `${byDay}.`}
      </p>
      <div className="mt-6 pr-24 pl-10">
        <div className={cn("relative", plotHeight)}>
          {[0, top / 2, top].map((value) => (
            <div key={value} aria-hidden="true" className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(value / top) * 100}%` }}>
              <span className="absolute right-full mr-2 -translate-y-1/2 text-xs tabular-nums text-ink-2">{formatCount(value)}</span>
            </div>
          ))}
          <div {...scrub} aria-label="Credits used so far, against the period before" aria-valuetext={byDay} className={cn("absolute inset-0 touch-pan-y rounded-sm", plotFocus)}>
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className={cn("size-full overflow-visible", drawing && "motion-safe:animate-[zox-uncover_var(--dur-slow)_var(--ease-zox)_both]")}
            >
              <path d={stepPath(pace.before, top)} fill="none" strokeWidth={1.5} vectorEffect="non-scaling-stroke" className="stroke-chart-before" />
              <path d={stepPath(pace.now, top)} fill="none" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-ink" />
            </svg>
            {index !== null ? (
              <div aria-hidden="true" className="absolute inset-y-0 w-px bg-track" style={{ left: `${((index + 1) / days) * 100}%` }}>
                <span className="absolute left-1/2 size-2 -translate-1/2 rounded-full bg-chart-before ring-2 ring-paper" style={{ top: `${100 - ((pace.before[index] ?? 0) / top) * 100}%` }} />
                <span className="absolute left-1/2 size-2 -translate-1/2 rounded-full bg-ink ring-2 ring-paper" style={{ top: `${100 - ((pace.now[index] ?? 0) / top) * 100}%` }} />
              </div>
            ) : null}
          </div>
          <span aria-hidden="true" className={cn(line, "font-medium text-ink")} style={{ top: `${names.now}rem` }}>
            Now {formatCount(totalNow)}
          </span>
          <span aria-hidden="true" className={cn(line, "text-ink-2")} style={{ top: `${names.before}rem` }}>
            Before {formatCount(totalBefore)}
          </span>
        </div>
        <div aria-hidden="true" className="mt-2 flex justify-between text-xs text-ink-2">
          <span>Day 1</span>
          <span>Day {days}</span>
        </div>
      </div>
    </section>
  );
}

/** Loading placeholder: the heading, the sentence and the plot with its days. */
export function UsagePaceSkeleton() {
  return (
    <div aria-hidden="true" className="min-w-0">
      <Skeleton className="h-lh w-28 text-lg" />
      <div className={cn("mt-1 text-sm", sentenceRoom)}>
        <Skeleton className="h-lh w-64 max-w-full" />
      </div>
      <Skeleton className={cn("mt-6 rounded-md", plotHeight)} />
      <div className="mt-2 h-lh text-xs" />
    </div>
  );
}
