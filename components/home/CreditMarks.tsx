"use client";

import { useState, type CSSProperties } from "react";
import { kindFill, markPaint } from "@/components/usage/kinds";
import { cn } from "@/lib/cn";
import { FREE_DAILY_CREDITS } from "@/lib/pricing";
import type { UsageKind } from "@/lib/usageCharts";

/**
 * Today's free credits, one mark each. Standing marks are still there to
 * spend. Spent ones, from the left in the order they went, are stubs in the
 * color of what they went on, so the row is also the start of the day's
 * story. When a message is answered its marks drop one after another, and
 * when the free credits come back they stand up again the same way.
 * The line above them, "Free today: 7 of 15", says it in words.
 */
export function CreditMarks({ spent }: { spent: UsageKind[] }) {
  const used = spent.length;

  // Only the marks that change take turns. The first of them is where the
  // count was, or where it is now when credits came back. Before any
  // change there is none.
  const [last, setLast] = useState({ used, first: FREE_DAILY_CREDITS });
  if (last.used !== used) setLast({ used, first: Math.min(used, last.used) });

  return (
    <div aria-hidden="true" className="flex h-10 w-full gap-2">
      {Array.from({ length: FREE_DAILY_CREDITS }, (_, place) => {
        const kind = spent[place];
        return (
          <span
            key={place}
            data-spent={kind !== undefined}
            className={cn("credit-mark max-w-5 flex-1 md:max-w-2.5", markPaint, kind ? kindFill[kind] : "bg-ink forced-colors:bg-[CanvasText]")}
            style={{ "--place": place, "--turn": Math.max(0, place - last.first) } as CSSProperties}
          />
        );
      })}
    </div>
  );
}
