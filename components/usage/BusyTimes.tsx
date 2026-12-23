"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { useUsageTimes } from "@/hooks/useUsageTimes";
import type { UsageTimes } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { requestCount } from "@/lib/format";
import { WEEKDAYS, blockLabel, blockStart, busyTimes, heatLevel, type BusyTimes as Busy } from "@/lib/usageCharts";
import { markPaint, plotFocus } from "./kinds";

const HEADING_ID = "usage-times-heading";
/** Fewer to more. The first is a square with no requests in it. */
const heatFill = ["bg-wash", "bg-heat-1", "bg-heat-2", "bg-heat-3", "bg-heat-4"] as const;
/** The weekday names on the left, then eight squares. The skeleton uses it too. */
const gridColumns = "grid grid-cols-[2.25rem_repeat(8,minmax(0,1fr))] gap-1";

type Square = { weekday: number; block: number };

const squareName = ({ weekday, block }: Square, busy: Busy): string =>
  `${WEEKDAYS[weekday]}, ${blockLabel(block)}: ${requestCount(busy.grid[weekday][block])}`;

/**
 * The squares: weekdays down, three-hour blocks across. One tab stop, moved
 * with the arrow keys; pointing at or tapping a square picks it too. What it
 * holds is read out from its own label, and written above the grid.
 */
function Grid({ busy, onPick }: { busy: Busy; onPick: (square: Square | null) => void }) {
  const [current, setCurrent] = useState<Square>(busy.lead ?? { weekday: 0, block: 0 });
  const squares = useRef(new Map<string, HTMLDivElement>());
  const blocks = busy.grid[0].length;

  const move = (event: KeyboardEvent, { weekday, block }: Square) => {
    // With Alt, Ctrl or Command held these are the browser's own shortcuts.
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const to: Record<string, Square> = {
      ArrowUp: { weekday: Math.max(0, weekday - 1), block },
      ArrowDown: { weekday: Math.min(WEEKDAYS.length - 1, weekday + 1), block },
      ArrowLeft: { weekday, block: Math.max(0, block - 1) },
      ArrowRight: { weekday, block: Math.min(blocks - 1, block + 1) },
      Home: { weekday, block: 0 },
      End: { weekday, block: blocks - 1 },
    };
    const next = to[event.key];
    if (!next) return;
    event.preventDefault();
    squares.current.get(`${next.weekday}-${next.block}`)?.focus();
  };

  return (
    <div
      role="grid"
      aria-labelledby={HEADING_ID}
      aria-readonly="true"
      onPointerLeave={(event) => event.pointerType === "mouse" && onPick(null)}
      // The browser took the finger over to scroll the page: it only passed by.
      onPointerCancel={() => onPick(null)}
    >
      {busy.grid.map((row, weekday) => (
        <div key={WEEKDAYS[weekday]} role="row" className={cn(gridColumns, "mb-1")}>
          <span role="rowheader" aria-label={WEEKDAYS[weekday]} className="self-center text-xs text-ink-2">
            {WEEKDAYS[weekday].slice(0, 3)}
          </span>
          {row.map((count, block) => {
            const square = { weekday, block };
            const chosen = current.weekday === weekday && current.block === block;
            return (
              <div
                key={block}
                ref={(node) => {
                  if (node) squares.current.set(`${weekday}-${block}`, node);
                  else squares.current.delete(`${weekday}-${block}`);
                }}
                role="gridcell"
                tabIndex={chosen ? 0 : -1}
                aria-label={squareName(square, busy)}
                onFocus={() => {
                  setCurrent(square);
                  onPick(square);
                }}
                onBlur={() => onPick(null)}
                onPointerEnter={() => onPick(square)}
                onKeyDown={(event) => move(event, square)}
                className={cn("h-6 rounded-xs", markPaint, heatFill[heatLevel(count, busy.busiest)], plotFocus)}
              />
            );
          })}
        </div>
      ))}
      <div aria-hidden="true" className={cn(gridColumns, "mt-2 text-xs text-ink-2")}>
        <span />
        {Array.from({ length: blocks }, (_, block) => (
          <span key={block} className="whitespace-nowrap">
            {block % 2 === 0 ? blockStart(block) : null}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The grid, the sentence over it and the key under it, or one line while there is too little to call a habit. */
function Loaded({ times }: { times: UsageTimes }) {
  const [picked, setPicked] = useState<Square | null>(null);
  const busy = busyTimes(times);
  if (!busy) {
    return <p className="mt-1 max-w-[60ch] text-sm text-ink-2">A few more days with Zox and your usual times show up here.</p>;
  }
  // "Busiest", not "mostly": the leading square leads the others, and still holds a small part of all requests.
  const usual = busy.lead ? `Busiest: ${WEEKDAYS[busy.lead.weekday]}s, ${blockLabel(busy.lead.block)}.` : "More color, more requests.";
  return (
    <>
      {/* On the narrowest phones the sentence takes two lines and a square's takes one. Both lines are held, so the grid stays under the finger. */}
      <p aria-hidden={picked ? true : undefined} className="mt-1 text-sm tabular-nums text-ink-2 max-[22rem]:min-h-[2lh]">
        {picked ? `${squareName(picked, busy)}.` : `${usual} Last ${times.days} days.`}
      </p>
      <div className="mt-6">
        <Grid busy={busy} onPick={setPicked} />
        <p aria-hidden="true" className="mt-4 flex items-center gap-1 text-xs text-ink-2">
          <span className="mr-1">Fewer</span>
          {heatFill.map((fill) => (
            <span key={fill} className={cn("size-3 rounded-xs", markPaint, fill)} />
          ))}
          <span className="ml-1">More</span>
        </p>
      </div>
    </>
  );
}

/**
 * When the person uses Zox: requests by weekday and time of day over the
 * last 90 days, whatever the period switch says. A week or two holds each
 * weekday too few times to show a habit. It comes from a request of its own
 * and has its own loading and failed states.
 */
export function BusyTimes({ accountId }: { accountId: string }) {
  const { times, error, isValidating, refresh } = useUsageTimes(accountId);
  // 401 is already on its way to the sign-in page, so it stays as loading.
  const failed = !times && error !== undefined && error.status !== 401;

  return (
    <section aria-labelledby={HEADING_ID} aria-busy={!times && !failed ? true : undefined} className="min-w-0">
      <h2 id={HEADING_ID} className="text-lg font-semibold text-ink">
        When you use Zox
      </h2>
      {times ? (
        <Loaded times={times} />
      ) : failed ? (
        <ErrorState
          message="Couldn't load your busy times. Try again."
          onRetry={() => void refresh()}
          retryLabel={isValidating ? "Trying again" : "Try again"}
        />
      ) : (
        <BusyTimesSkeletonBody />
      )}
    </section>
  );
}

function BusyTimesSkeletonBody() {
  return (
    <div aria-hidden="true">
      <Skeleton className="mt-1 h-lh w-64 max-w-full text-sm" />
      <Skeleton className="mt-6 h-48 rounded-md" />
    </div>
  );
}

/** Loading placeholder for the whole section, before the account has answered. */
export function BusyTimesSkeleton() {
  return (
    <div aria-hidden="true" className="min-w-0">
      <Skeleton className="h-lh w-48 text-lg" />
      <BusyTimesSkeletonBody />
    </div>
  );
}
