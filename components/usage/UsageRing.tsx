"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import type { UsageToolTotal } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { creditCount, formatCount } from "@/lib/format";
import { usageRows } from "@/lib/usage";
import { USAGE_KINDS, kindTotals, leadingKind, ringParts } from "@/lib/usageCharts";
import { KindDot, kindStroke } from "./kinds";

const HEADING_ID = "usage-ring-heading";
/** The tools listed before "Show more". */
const FIRST_ROWS = 5;

// The ring, in the units of its own 160 by 160 box.
const BOX = 160;
const RADIUS = 62;
const THICKNESS = 20;
const GAP = 2.5;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** The kinds with their totals, between the heading and the ring. */
const kindKey = "mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm";

const kindName = (kind: string): string => USAGE_KINDS.find((item) => item.kind === kind)?.label ?? "Other";

/**
 * Where the credits went over the period: a ring of the kinds, with the
 * leading one named in the middle, and the tools beside it with their exact
 * numbers, the costliest first. The numbers settle what slices of a ring
 * leave close. The kinds are named with their own totals right above it, so
 * no slice is known by its color alone, and the ring itself only repeats
 * what is written: it is hidden from assistive tech.
 *
 * When everything went on one kind there is nothing to divide, and a
 * sentence stands in for the ring. A tool that cost nothing reads "Free".
 */
export function UsageRing({ usage, shown, drawing }: { usage: UsageToolTotal[]; shown: string; drawing: boolean }) {
  const [open, setOpen] = useState(false);
  const kinds = kindTotals(usage);
  const lead = leadingKind(kinds);
  const rows = usageRows(usage);
  const more = rows.length - FIRST_ROWS;
  if (!lead) return null;
  const credits = USAGE_KINDS.reduce((sum, { kind }) => sum + kinds[kind], 0);

  return (
    <section aria-labelledby={HEADING_ID} className="min-w-0">
      <h2 id={HEADING_ID} className="text-lg font-semibold text-ink">
        Where your credits went
      </h2>
      <p className="mt-1 text-sm text-ink-2">
        {lead.only
          ? `All of it went on ${lead.label.toLowerCase()}: ${creditCount(credits)}, last ${shown}.`
          : `Credits for each tool, last ${shown}.`}
        {lead.only ? null : (
          <span className="sr-only">
            {" "}
            {lead.percent}% went on {lead.label.toLowerCase()}.
          </span>
        )}
      </p>
      {lead.only ? null : (
        <ul role="list" aria-label="Credits for each kind" className={kindKey}>
          {USAGE_KINDS.filter(({ kind }) => kinds[kind] > 0).map(({ kind, label }) => (
            <li key={kind} className="flex items-center gap-2 text-ink-2">
              <KindDot kind={kind} />
              <span>
                {label} <span className="tabular-nums text-ink">{formatCount(kinds[kind])}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
        {lead.only ? null : (
          <div
            aria-hidden="true"
            className={cn(
              "relative size-40 shrink-0 self-center sm:self-start",
              drawing && "motion-safe:animate-[zox-uncover_var(--dur-slow)_var(--ease-zox)_both]",
            )}
          >
            <svg viewBox={`0 0 ${BOX} ${BOX}`} className="size-full -rotate-90">
              {ringParts(kinds, CIRCUMFERENCE, GAP).map((part) => (
                <circle
                  key={part.kind}
                  cx={BOX / 2}
                  cy={BOX / 2}
                  r={RADIUS}
                  fill="none"
                  strokeWidth={THICKNESS}
                  strokeDasharray={`${part.length} ${CIRCUMFERENCE}`}
                  strokeDashoffset={-part.start}
                  className={kindStroke[part.kind]}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-display text-xl font-semibold text-ink">{lead.percent}%</span>
              <span className="max-w-20 text-xs text-ink-2">{lead.label}</span>
            </div>
          </div>
        )}
        <div className="min-w-0 flex-1">
          {/* role="list": Safari drops list semantics from a list with no markers. */}
          <ul role="list" className="divide-y divide-line border-y border-line">
            {(open ? rows : rows.slice(0, FIRST_ROWS)).map((row) => (
              <li key={row.label} className="flex items-center gap-3 py-2.5 text-sm">
                <KindDot kind={row.kind} />
                <span className="min-w-0 flex-1 wrap-break-word text-ink">
                  {row.label}
                  <span className="sr-only">, {kindName(row.kind)}</span>
                </span>
                <span className="shrink-0 font-medium tabular-nums text-ink">
                  {row.credits > 0 ? (
                    <>
                      {formatCount(row.credits)}
                      <span className="sr-only"> {row.credits === 1 ? "credit" : "credits"}</span>
                    </>
                  ) : (
                    "Free"
                  )}
                </span>
              </li>
            ))}
          </ul>
          {more > 0 ? (
            <Button variant="quiet" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-2 -ml-5">
              {open ? "Show fewer" : `Show ${more} more`}
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** Loading placeholder: the ring beside five rows, or above them on phones. */
export function UsageRingSkeleton() {
  return (
    <div aria-hidden="true" className="min-w-0">
      <Skeleton className="h-lh w-60 max-w-full text-lg" />
      <Skeleton className="mt-1 h-lh w-52 max-w-full text-sm" />
      <Skeleton className="mt-3 h-lh w-80 max-w-full text-sm" />
      <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
        <Skeleton className="size-40 shrink-0 self-center rounded-full sm:self-start" />
        <ul className="min-w-0 flex-1 divide-y divide-line border-y border-line">
          {Array.from({ length: FIRST_ROWS }, (_, index) => (
            <li key={index} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <Skeleton className="h-lh w-32" />
              <Skeleton className="h-lh w-8" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
