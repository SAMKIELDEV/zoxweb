import { Figure, Figures, FiguresSkeleton } from "@/components/ui/Figures";
import type { UsageDay } from "@/lib/api/types";
import { formatCount } from "@/lib/format";
import { sumDays } from "@/lib/usage";
import { daysUsed } from "@/lib/usageCharts";

/** What the period adds up to: credits, the page's largest number, then requests and the days Zox was used. */
export function UsageFigures({ daily }: { daily: UsageDay[] }) {
  const { credits, requests } = sumDays(daily);
  return (
    <Figures>
      <Figure label="Credits used" lead>
        {formatCount(credits)}
      </Figure>
      <Figure label="Requests">{formatCount(requests)}</Figure>
      <Figure label="Days you used Zox" after={`of ${daily.length}`}>
        {formatCount(daysUsed(daily))}
      </Figure>
    </Figures>
  );
}

export function UsageFiguresSkeleton() {
  return (
    <FiguresSkeleton
      widths={[
        ["w-20", "w-24"],
        ["w-15", "w-14"],
        ["w-30", "w-20"],
      ]}
    />
  );
}
