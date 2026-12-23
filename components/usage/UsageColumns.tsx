"use client";

import { Skeleton } from "@/components/ui/Skeleton";
import { useScrub } from "@/hooks/useScrub";
import { cn } from "@/lib/cn";
import { creditCount, formatCount, requestCount } from "@/lib/format";
import { FREE_DAILY_CREDITS } from "@/lib/pricing";
import { formatDay, formatDayShort } from "@/lib/usage";
import { USAGE_KINDS, axisTop, isWeekly, showsFreeLine, tallestColumn, type UsageColumn } from "@/lib/usageCharts";
import { KindDot, kindFill, markPaint, plotFocus } from "./kinds";

const HEADING_ID = "usage-chart-heading";
/** The plot's height, without the dates under it. The skeleton uses it too. */
const plotHeight = "h-44 md:h-60";
/** When the free line is drawn, the axis goes a little past it, so the line never sits on the top edge. */
const FREE_LINE_ROOM = 1.25;
/**
 * How much of the plot the tallest column's number takes, with the space
 * under it: 22px of the 176px it is on phones. On a day of 13 or 14 credits
 * it stands where the free line runs, so the line leaves a gap for it. (A
 * background behind the number would show as a box on the page's grain.)
 */
const NUMBER_SHARE = 22 / 176;
/** Columns grow from the baseline one after another. This many milliseconds apart, a month is up in under half a second. */
const RISE_STEP_MS = 12;

/** "Wed, Dec 16", or "Dec 10 to Dec 16" for a week. */
const columnName = (column: UsageColumn, weekly: boolean): string =>
  weekly ? `${formatDay(column.from)} to ${formatDay(column.to)}` : formatDayShort(column.from);

/** What a column cost, in words. A day that was used but cost nothing says so. */
const columnCost = (column: UsageColumn): string => {
  if (column.credits > 0) return creditCount(column.credits);
  return column.requests > 0 ? `${requestCount(column.requests)}, no credits` : "nothing used";
};

/** "Chat 10", "Files and media 13": the kinds a column is made of. */
const columnParts = (column: UsageColumn): string[] =>
  USAGE_KINDS.filter(({ kind }) => column.kinds[kind] > 0).map(({ kind, label }) => `${label} ${formatCount(column.kinds[kind])}`);

/**
 * Credits used per day (per week over 90 days) as columns, each split by
 * what the credits went on. It is the page's focal chart. Days with no
 * columns were quiet; nothing is drawn between two days, because nothing
 * happened between them.
 *
 * One line above the plot says what the picked column holds, so there is no
 * tooltip to cover the columns or sit under a finger. Only the tallest
 * column carries its number. The drawing itself is a slider to assistive
 * tech (useScrub), and a table holds the same numbers.
 */
export function UsageColumns({ columns, days, shown, drawing }: { columns: UsageColumn[]; days: number; shown: string; drawing: boolean }) {
  const weekly = isWeekly(days);
  const { index, scrub } = useScrub(columns.length);
  const freeLine = showsFreeLine(columns, days, FREE_DAILY_CREDITS);
  const tallest = tallestColumn(columns);
  const top = axisTop(Math.max(columns[tallest]?.credits ?? 0, freeLine ? FREE_DAILY_CREDITS * FREE_LINE_ROOM : 0));
  const present = USAGE_KINDS.filter(({ kind }) => columns.some((column) => column.kinds[kind] > 0));
  const title = weekly ? "Credits per week" : "Credits per day";
  const picked = index === null ? null : columns[index];
  const spoken = columns[index ?? columns.length - 1];
  const middle = Math.floor((columns.length - 1) / 2);

  const tallestAt = `${((tallest + 0.5) / columns.length) * 100}%`;
  const room = tallest < 0 ? Infinity : FREE_DAILY_CREDITS - columns[tallest].credits;
  // A mask only has to be opaque where the line shows: the color it is written in is never seen.
  const gapInLine =
    room > 0 && room / top < NUMBER_SHARE
      ? `linear-gradient(to right, var(--color-ink) calc(${tallestAt} - 0.875rem), transparent 0 calc(${tallestAt} + 0.875rem), var(--color-ink) 0)`
      : undefined;

  return (
    <section aria-labelledby={HEADING_ID}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id={HEADING_ID} className="text-lg font-semibold text-ink">
          {title}
        </h2>
        {/* role="list": Safari drops list semantics from a list with no markers. */}
        <ul role="list" aria-label="What the colors mean" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">
          {present.map(({ kind, label }) => (
            <li key={kind} className="flex items-center gap-2">
              <KindDot kind={kind} />
              {label}
            </li>
          ))}
          {freeLine ? (
            <li className="flex items-center gap-2 text-ink-2">
              <span aria-hidden="true" className="w-5 border-t border-dashed border-ink-2" />
              {FREE_DAILY_CREDITS} free a day
            </li>
          ) : null}
        </ul>
      </div>

      {/* The slider says this to assistive tech. Two lines are held on phones, where a full readout takes them, so the plot stays put. */}
      <p aria-hidden="true" className="mt-2 min-h-[2lh] text-sm tabular-nums text-ink-2 sm:min-h-lh">
        {picked ? (
          <>
            <span className="font-medium text-ink">
              {columnName(picked, weekly)}: {columnCost(picked)}
            </span>
            {columnParts(picked).map((part) => ` · ${part}`)}
          </>
        ) : (
          `Point at or tap a ${weekly ? "week" : "day"} to see what it went on.`
        )}
      </p>

      <div className="mt-6 pl-9">
        <div className={cn("relative", plotHeight)}>
          {[0, top / 2, top].map((value) => (
            <div key={value} aria-hidden="true" className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(value / top) * 100}%` }}>
              <span className="absolute right-full mr-2 -translate-y-1/2 text-xs tabular-nums text-ink-2">{formatCount(value)}</span>
            </div>
          ))}
          <div
            {...scrub}
            aria-label={title}
            aria-valuetext={spoken ? `${columnName(spoken, weekly)}: ${[columnCost(spoken), ...columnParts(spoken)].join(", ")}` : undefined}
            className={cn("absolute inset-0 flex touch-pan-y items-end rounded-sm", plotFocus)}
          >
            {columns.map((column, position) => (
              <div
                key={column.from}
                className={cn(
                  "relative flex h-full flex-1 items-end justify-center transition-opacity duration-(--dur-fast) ease-zox",
                  index !== null && index !== position && "opacity-30",
                )}
              >
                {column.credits > 0 ? (
                  // The whole stack is as tall as the day's credits, the 2px gaps included. Its parts share that height by their credits.
                  <div
                    className={cn(
                      "flex w-3/5 max-w-6 origin-bottom flex-col-reverse gap-0.5 overflow-hidden rounded-t-xs",
                      drawing && "motion-safe:animate-[zox-rise_var(--dur-slow)_var(--ease-zox)_both]",
                    )}
                    style={{ height: `${(column.credits / top) * 100}%`, animationDelay: `${position * RISE_STEP_MS}ms` }}
                  >
                    {USAGE_KINDS.map(({ kind }) =>
                      column.kinds[kind] > 0 ? (
                        <div key={kind} className={cn("min-h-px basis-0", markPaint, kindFill[kind])} style={{ flexGrow: column.kinds[kind] }} />
                      ) : null,
                    )}
                  </div>
                ) : column.requests > 0 ? (
                  <div className={cn("h-0.5 w-3/5 max-w-6 bg-track", markPaint)} />
                ) : null}
              </div>
            ))}
          </div>
          {freeLine ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 border-t border-dashed border-ink-2"
              style={{ bottom: `${(FREE_DAILY_CREDITS / top) * 100}%`, maskImage: gapInLine }}
            />
          ) : null}
          {tallest >= 0 ? (
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute mb-1 -translate-x-1/2 text-xs font-medium whitespace-nowrap tabular-nums text-ink transition-opacity duration-(--dur-fast) ease-zox",
                index !== null && index !== tallest && "opacity-30",
              )}
              style={{ bottom: `${(columns[tallest].credits / top) * 100}%`, left: tallestAt }}
            >
              {formatCount(columns[tallest].credits)}
            </span>
          ) : null}
        </div>
        <div aria-hidden="true" className="relative mt-2 h-lh text-xs text-ink-2">
          <span className="absolute left-0">{formatDay(columns[0]?.from ?? "")}</span>
          <span className="absolute -translate-x-1/2" style={{ left: `${((middle + 0.5) / columns.length) * 100}%` }}>
            {formatDay(columns[middle]?.from ?? "")}
          </span>
          {/* Not "This week": the weeks here end today, whatever day it is. */}
          <span className="absolute right-0">{weekly ? "Last 7 days" : "Today"}</span>
        </div>
      </div>

      {/* The hiding is on a box around the table: a table ignores a width smaller than its cells, and would push a phone's page sideways. */}
      <div className="sr-only">
        <table>
          <caption>
            {title}, last {shown}
          </caption>
          <thead>
            <tr>
              <th scope="col">{weekly ? "Week" : "Day"}</th>
              <th scope="col">Credits</th>
              {present.map(({ kind, label }) => (
                <th key={kind} scope="col">
                  {label}
                </th>
              ))}
              <th scope="col">Requests</th>
            </tr>
          </thead>
          <tbody>
            {columns.map((column) => (
              <tr key={column.from}>
                <th scope="row">{columnName(column, weekly)}</th>
                <td>{formatCount(column.credits)}</td>
                {present.map(({ kind }) => (
                  <td key={kind}>{formatCount(column.kinds[kind])}</td>
                ))}
                <td>{formatCount(column.requests)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Loading placeholder: the heading, the line under it and the plot with its dates, each as tall as the real one. */
export function UsageColumnsSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="h-lh w-40 text-lg" />
      <div className="mt-2 min-h-[2lh] text-sm sm:min-h-lh">
        <Skeleton className="h-lh w-72 max-w-full" />
      </div>
      <Skeleton className={cn("mt-6 rounded-md", plotHeight)} />
      <div className="mt-2 h-lh text-xs" />
    </div>
  );
}
