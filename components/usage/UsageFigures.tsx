import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import type { UsageDay } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";
import { sumDays } from "@/lib/usage";
import { daysUsed } from "@/lib/usageCharts";

/** One row of figures between hairlines, not three cards. On phones credits take a line of their own. */
const row = "flex flex-wrap items-end gap-x-10 gap-y-4 border-y border-line py-5";
const first = "basis-full sm:basis-auto";

function Figure({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className="mt-1 text-ink">{children}</dd>
    </div>
  );
}

/** What the period adds up to: credits, the page's largest number, then requests and the days Zox was used. */
export function UsageFigures({ daily }: { daily: UsageDay[] }) {
  const { credits, requests } = sumDays(daily);
  return (
    <dl className={row}>
      <Figure label="Credits used" className={first}>
        <span className="font-display text-2xl font-semibold tracking-tight">{formatCount(credits)}</span>
      </Figure>
      <Figure label="Requests">
        <span className="text-xl font-medium">{formatCount(requests)}</span>
      </Figure>
      <Figure label="Days you used Zox">
        <span className="text-xl font-medium">{formatCount(daysUsed(daily))}</span> <span className="text-base text-ink-2">of {daily.length}</span>
      </Figure>
    </dl>
  );
}

/** Loading placeholder: the three labels with their numbers, each as tall as the real one. */
export function UsageFiguresSkeleton() {
  return (
    <div aria-hidden="true" className={row}>
      {["text-2xl w-24", "text-xl w-14", "text-xl w-20"].map((size, index) => (
        <div key={size} className={cn(index === 0 && first)}>
          <Skeleton className="h-lh w-24 text-sm" />
          <Skeleton className={cn("mt-1 h-lh", size)} />
        </div>
      ))}
    </div>
  );
}
