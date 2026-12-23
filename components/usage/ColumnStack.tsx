"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { USAGE_KINDS, type UsageColumn } from "@/lib/usageCharts";
import { kindFill, markPaint } from "./kinds";

/** Columns grow from the baseline one after another. This many milliseconds apart, a month is up in under half a second. */
const RISE_STEP_MS = 12;

interface ColumnStackProps {
  column: UsageColumn;
  /** The credits the plot's full height stands for. */
  top: number;
  /** The column's place in the row, which decides when it grows. */
  position: number;
  drawing: boolean;
}

/** One day (or week) of credits as a column, split by what they went on. Usage and Home draw their days with it. */
export function ColumnStack({ column, top, position, drawing }: ColumnStackProps) {
  if (column.credits > 0) {
    return (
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
    );
  }
  return column.requests > 0 ? <div className={cn("h-0.5 w-3/5 max-w-6 bg-track", markPaint)} /> : null;
}

/** The period Home shows, and the one Usage opens on. */
export const TRAVEL_DAYS = 14;

/** True while a page with the 14-day columns is on screen. */
let onScreen = false;

/**
 * The same 14 days are on Home and on Usage, so when one page takes the
 * other's place the columns travel over (a view transition: give the plot
 * this `name`). `arrived` is true on the page they travelled to, which
 * then must not draw them from nothing again.
 */
export function useColumnsTravel(days: number): { name: string; arrived: boolean } {
  const travels = days === TRAVEL_DAYS;
  // Read while this page is first drawn: the page it replaces is still there then.
  const [arrived] = useState(() => travels && onScreen);

  useEffect(() => {
    if (!travels) return;
    onScreen = true;
    return () => {
      onScreen = false;
    };
  }, [travels]);

  return { name: travels ? "usage-columns" : "auto", arrived };
}
