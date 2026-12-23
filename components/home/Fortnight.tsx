"use client";

import { ViewTransition, useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { ColumnStack, TRAVEL_DAYS, useColumnsTravel } from "@/components/usage/ColumnStack";
import { KindDot } from "@/components/usage/kinds";
import { useUsageSeries } from "@/hooks/useUsageSeries";
import type { UsageSeries } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { creditCount, requestCount } from "@/lib/format";
import { FREE_DAILY_CREDITS } from "@/lib/pricing";
import { formatDay, sumDays } from "@/lib/usage";
import { USAGE_KINDS, columnsScale, usageColumns } from "@/lib/usageCharts";
import { BlockHead } from "./BlockHead";

const HEADING_ID = "fortnight-heading";
const USAGE = "/dashboard/usage";

/** How long the columns take to grow. After it they redraw without motion. */
const DRAW_MS = 900;

/**
 * The last 14 days in one small chart, the way to Usage: the whole block
 * opens it, and the columns travel over to the larger chart there.
 * It has its own request, so it has its own states:
 * - loading: a skeleton under the real heading
 * - failed: one line and a retry
 * - nothing in 14 days: one line saying so
 * `newest` is when the latest request was made. When it changes the days
 * are read again at once, so the chart follows the list beside it.
 */
export function Fortnight({ newest }: { newest: string | undefined }) {
  const { series, error, isValidating, refresh } = useUsageSeries(TRAVEL_DAYS, true);

  const seen = useRef(newest);
  useEffect(() => {
    if (seen.current === newest) return;
    seen.current = newest;
    void refresh();
  }, [newest, refresh]);

  // 401 is already on its way to the sign-in page, so keep the skeleton.
  const failed = !series && error !== undefined && error.status !== 401;
  const { credits, requests } = sumDays(series?.daily ?? []);

  return (
    <section aria-labelledby={HEADING_ID} aria-busy={!series && !failed ? true : undefined} className={cn("min-w-0", !failed && "group relative")}>
      <BlockHead id={HEADING_ID} title="Last 14 days" href={USAGE} link="Open Usage" wholeBlock={!failed} />
      {series ? (
        requests > 0 ? (
          <>
            <p className="text-sm text-ink-2">
              <span className="font-medium tabular-nums text-ink">{creditCount(credits)}</span>, <span className="tabular-nums">{requestCount(requests)}</span>
            </p>
            <Columns series={series} />
          </>
        ) : (
          <EmptyState message="Nothing in the last 14 days. Send Zox a message on WhatsApp and it shows up." className="border-y border-line" />
        )
      ) : failed ? (
        <ErrorState message="Couldn't load your last 14 days. Try again." onRetry={() => void refresh()} retrying={isValidating} className="border-y border-line" />
      ) : (
        <ColumnsSkeleton />
      )}
    </section>
  );
}

/** The columns, with only the tallest one numbered. Usage has the axis, the free line and every day's figures. */
function Columns({ series }: { series: UsageSeries }) {
  const travel = useColumnsTravel(series.days);
  const [drawing, setDrawing] = useState(!travel.arrived);
  useEffect(() => {
    const timer = window.setTimeout(() => setDrawing(false), DRAW_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const columns = usageColumns(series);
  const { tallest, top } = columnsScale(columns, series.days, FREE_DAILY_CREDITS);
  const peak = columns[tallest];
  const today = columns.at(-1);
  const middle = Math.floor((columns.length - 1) / 2);
  const center = (index: number) => `${((index + 0.5) / columns.length) * 100}%`;
  const spoken = [
    "Credits per day.",
    peak ? `The most was ${creditCount(peak.credits)}, ${peak === today ? "today" : `on ${formatDay(peak.from)}`}.` : "None of those days cost any credits.",
    peak && today && peak !== today ? `Today: ${creditCount(today.credits)}.` : "",
  ].join(" ");

  return (
    <>
      <div role="img" aria-label={spoken.trim()} className="mt-6">
        <div className="relative h-44">
          <div className="absolute inset-x-0 bottom-0 border-t border-line" />
          <ViewTransition name={travel.name} default="none" share="columns-travel">
            <div className="absolute inset-0 flex items-end">
              {columns.map((column, position) => (
                <div key={column.from} className="flex h-full flex-1 items-end justify-center">
                  <ColumnStack column={column} top={top} position={position} drawing={drawing} />
                </div>
              ))}
            </div>
          </ViewTransition>
          {peak ? (
            <span
              className={cn(
                "absolute mb-1 -translate-x-1/2 text-xs font-medium whitespace-nowrap tabular-nums text-ink",
                drawing && "motion-safe:animate-[zox-settle_var(--dur-base)_var(--ease-zox)_380ms_backwards]",
              )}
              style={{ bottom: `${(peak.credits / top) * 100}%`, left: center(tallest) }}
            >
              {peak.credits}
            </span>
          ) : null}
        </div>
        <div className="relative mt-2 h-lh text-xs text-ink-2">
          <span className="absolute left-0">{formatDay(columns[0]?.from ?? "")}</span>
          <span className="absolute -translate-x-1/2" style={{ left: center(middle) }}>
            {formatDay(columns[middle]?.from ?? "")}
          </span>
          <span className="absolute right-0">Today</span>
        </div>
      </div>
      {/* role="list": Safari drops list semantics from a list with no markers. */}
      <ul role="list" aria-label="What the colors mean" className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">
        {USAGE_KINDS.filter(({ kind }) => columns.some((column) => column.kinds[kind] > 0)).map(({ kind, label }) => (
          <li key={kind} className="flex items-center gap-2">
            <KindDot kind={kind} />
            {label}
          </li>
        ))}
      </ul>
    </>
  );
}

function ColumnsSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="h-lh w-44 text-sm" />
      <Skeleton className="mt-6 h-44 rounded-md" />
      <div className="mt-2 h-lh text-xs" />
      <Skeleton className="mt-4 h-lh w-72 max-w-full text-sm" />
    </div>
  );
}

/** Loading placeholder while the account itself is still on its way. */
export function FortnightSkeleton() {
  return (
    <div aria-hidden="true" className="min-w-0">
      <Skeleton className="mb-3.5 h-lh w-32 text-lg" />
      <ColumnsSkeleton />
    </div>
  );
}
