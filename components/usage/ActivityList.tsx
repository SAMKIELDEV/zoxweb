"use client";

import { useState } from "react";
import { ActivityRows, ActivityRowsSkeleton } from "@/components/account/ActivityRows";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/States";
import type { Activity } from "@/lib/api/types";

/** The backend returns at most this many events and has no further pages. */
const BACKEND_LIMIT = 20;

/** The rows shown before "Show all", and in the loading placeholder. */
const FIRST_ROWS = 5;

/**
 * The newest requests, newest first, under their own heading. The period
 * switch does not change them.
 * - some requests: the first five, with a button for the rest, and a line
 *   saying only the newest 20 are kept here once the list is that long
 * - none: one line saying nothing has happened yet
 */
export function ActivityList({ items }: { items: Activity[] }) {
  const [open, setOpen] = useState(false);
  const more = items.length > FIRST_ROWS;

  return (
    <section aria-labelledby="usage-activity-heading" className="min-w-0">
      <h2 id="usage-activity-heading" className="mb-4 text-lg font-semibold text-ink">
        Latest requests
      </h2>
      {items.length === 0 ? (
        <EmptyState
          message="Nothing here yet. Send Zox a message on WhatsApp and it shows up."
          className="border-y border-line"
        />
      ) : (
        <>
          <ActivityRows items={open ? items : items.slice(0, FIRST_ROWS)} stacked />
          {more ? (
            <Button variant="quiet" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-2 -ml-5">
              {open ? "Show fewer" : `Show all ${items.length}`}
            </Button>
          ) : null}
          {open && items.length >= BACKEND_LIMIT ? (
            <p className="mt-1 text-sm text-ink-2">These are your {BACKEND_LIMIT} most recent.</p>
          ) : null}
        </>
      )}
    </section>
  );
}

/** Loading placeholder: the heading, five rows, and the room "Show all" takes under them for nearly everyone. */
export function ActivityListSkeleton() {
  return (
    <div aria-hidden="true" className="min-w-0">
      <Skeleton className="mb-4 h-lh w-44 text-lg" />
      <ActivityRowsSkeleton rows={FIRST_ROWS} stacked />
      <div className="mt-2 h-11" />
    </div>
  );
}
