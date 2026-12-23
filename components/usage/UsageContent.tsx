"use client";

import { useEffect, useState } from "react";
import { NotLinked } from "@/components/account/NotLinked";
import { PageHeader } from "@/components/shell/PageHeader";
import { pageBlocks } from "@/components/shell/layout";
import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useAccount } from "@/hooks/useAccount";
import { useUsageSeries } from "@/hooks/useUsageSeries";
import type { UsagePeriod, UsageSeries } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { requestCount } from "@/lib/format";
import { sumDays } from "@/lib/usage";
import { usageColumns, usagePace } from "@/lib/usageCharts";
import { ActivityList, ActivityListSkeleton } from "./ActivityList";
import { BusyTimes, BusyTimesSkeleton } from "./BusyTimes";
import { PeriodToggle, USAGE_PERIODS } from "./PeriodToggle";
import { UsageColumns, UsageColumnsSkeleton } from "./UsageColumns";
import { UsageFigures, UsageFiguresSkeleton } from "./UsageFigures";
import { UsagePace, UsagePaceSkeleton } from "./UsagePace";
import { UsageRing, UsageRingSkeleton } from "./UsageRing";

/** The period Usage opens on. */
const DEFAULT_PERIOD: UsagePeriod = 14;

/** How long the charts take to draw in, the stagger of the columns included. After it they redraw without motion. */
const DRAW_MS = 900;

/** Two charts side by side from 1280px, the wider one first; one under the other below that. */
const chartPair = "grid gap-12 lg:gap-16 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]";
/** The part the period switch does not control, under a hairline of its own. */
const steadyPair = cn(chartPair, "border-t border-line pt-12 lg:pt-16");
/** One line in place of the charts. The hairline of the part below closes it, so it has none of its own there. */
const periodNotice = "border-t border-line";

const periodLabel = (days: number): string => USAGE_PERIODS.find((item) => item.days === days)?.label ?? `${days} days`;

/**
 * Usage, in each of its states:
 * - loading: skeletons in the final layout
 * - failed: one line and a retry
 * - not linked: usage belongs to a WhatsApp number, so the way forward is
 *   linking one
 * - linked: the period switch beside the title, and under it what it
 *   controls (three figures, credits per day, where they went, and the pace
 *   against the period before), then what it does not (busy times over 90
 *   days, and the latest requests). Those parts come from three requests
 *   and each has its own loading, failed and empty states.
 * A closed account (403) renders nothing under the title; the shell already
 * says why.
 */
export function UsageContent() {
  const { snapshot, error, isValidating, refresh } = useAccount();
  const [period, setPeriod] = useState<UsagePeriod>(DEFAULT_PERIOD);

  if (!snapshot) {
    // 401 is already on its way to the sign-in page, so keep the skeleton.
    const failed = error !== undefined && error.status !== 401;
    return (
      <>
        <PageHeader title="Usage" controls={failed ? undefined : <PeriodToggleSkeleton />} />
        {error?.status === 403 ? null : failed ? (
          <ErrorState
            message="Couldn't load your usage. Try again."
            onRetry={() => void refresh()}
            retryLabel={isValidating ? "Trying again" : "Try again"}
            className="border-y border-line"
          />
        ) : (
          <LoadingRegion label="Loading your usage" className={pageBlocks}>
            <PeriodSkeleton />
            <div className={steadyPair}>
              <BusyTimesSkeleton />
              <ActivityListSkeleton />
            </div>
          </LoadingRegion>
        )}
      </>
    );
  }

  if (!snapshot.linked) {
    return (
      <>
        <PageHeader title="Usage" />
        <NotLinked body="Usage belongs to a WhatsApp number. Link yours and what you do with Zox shows up here." />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Usage" controls={<PeriodToggle value={period} onChange={setPeriod} />} />
      <div className={pageBlocks}>
        <PeriodUsage period={period} />
        <div className={steadyPair}>
          <BusyTimes accountId={snapshot.account.id} />
          <ActivityList items={snapshot.recent} />
        </div>
      </div>
    </>
  );
}

/** Everything the period switch controls, from its own request: loading, failed, and the charts. */
function PeriodUsage({ period }: { period: UsagePeriod }) {
  const { series, error, isValidating, refresh } = useUsageSeries(period, true);
  // While another period loads, the last one is still here. If the new one
  // then fails, its error must win: the old numbers under the new choice
  // would read as the new period's. A failed refresh of the period on
  // screen keeps it. 401 is already on its way to the sign-in page.
  const switching = series !== undefined && series.days !== period;
  const failed = error !== undefined && error.status !== 401;

  if (failed && (!series || switching)) {
    return (
      <ErrorState
        message="Couldn't load this period. Try again."
        onRetry={() => void refresh()}
        retryLabel={isValidating ? "Trying again" : "Try again"}
        className={periodNotice}
      />
    );
  }
  if (!series) {
    return (
      <LoadingRegion label="Loading this period" className={pageBlocks}>
        <PeriodSkeleton />
      </LoadingRegion>
    );
  }
  return <PeriodCharts series={series} switching={switching} />;
}

/**
 * The figures and the three charts of one period. While another period
 * loads, the last one stays on screen, dimmed (`switching`).
 * - nothing used: one line saying so
 * - used, but nothing cost credits: the figures and one line, since every
 *   chart here is about credits
 * - no fair period to compare with: no pace chart, and the ring takes the row
 */
function PeriodCharts({ series, switching }: { series: UsageSeries; switching: boolean }) {
  // The charts draw in together, once, when the first period arrives.
  // Polling and a change of period redraw without it.
  const [drawing, setDrawing] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setDrawing(false), DRAW_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const shown = periodLabel(series.days);
  const { credits, requests } = sumDays(series.daily);
  if (requests === 0) {
    return (
      <EmptyState
        message={`Nothing in the last ${shown}. Send Zox a message on WhatsApp and it shows up.`}
        className={periodNotice}
      />
    );
  }
  const pace = usagePace(series);

  return (
    <div
      aria-busy={switching || undefined}
      className={cn(pageBlocks, "transition-opacity duration-(--dur-fast) ease-zox", switching && "opacity-60")}
    >
      <UsageFigures daily={series.daily} />
      {credits === 0 ? (
        <p className="text-base text-ink-2">
          {requests === 1 ? "That request didn't cost any credits." : `None of those ${requestCount(requests)} cost any credits.`}
        </p>
      ) : (
        <>
          <UsageColumns columns={usageColumns(series)} days={series.days} shown={shown} drawing={drawing} />
          <div className={pace ? chartPair : "max-w-180"}>
            <UsageRing usage={series.byTool} shown={shown} drawing={drawing} />
            {pace ? <UsagePace pace={pace} shown={shown} drawing={drawing} /> : null}
          </div>
        </>
      )}
    </div>
  );
}

/** Loading placeholder for everything the period switch controls. */
function PeriodSkeleton() {
  return (
    <>
      <UsageFiguresSkeleton />
      <UsageColumnsSkeleton />
      <div className={chartPair}>
        <UsageRingSkeleton />
        <UsagePaceSkeleton />
      </div>
    </>
  );
}

function PeriodToggleSkeleton() {
  return <Skeleton className="h-12.5 w-full rounded-md sm:w-58" />;
}
