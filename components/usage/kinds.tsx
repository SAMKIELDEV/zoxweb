import { cn } from "@/lib/cn";
import type { UsageKind } from "@/lib/usageCharts";

/** Each kind's color as a fill and as a line. One kind, one color, on every chart. */
export const kindFill: Record<UsageKind, string> = {
  chat: "bg-chart-chat",
  media: "bg-chart-media",
  search: "bg-chart-search",
  other: "bg-chart-other",
};
export const kindStroke: Record<UsageKind, string> = {
  chat: "stroke-chart-chat",
  media: "stroke-chart-media",
  search: "stroke-chart-search",
  other: "stroke-chart-other",
};

/**
 * For every mark that is only a filled box: a column's parts, a square, a
 * dot. Windows' high contrast mode and printing both drop background
 * colors, and with them the whole chart. Put it on the mark itself and
 * never around text: it is inherited, and text has to keep the reader's
 * own colors.
 */
export const markPaint = "forced-color-adjust-none [print-color-adjust:exact]";

/** The square of color beside a kind's or a tool's name. The name carries the meaning, so it is hidden from assistive tech. */
export function KindDot({ kind }: { kind: UsageKind }) {
  return <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-xs", markPaint, kindFill[kind])} />;
}

/** The focus ring of a plot or a square that can be picked. */
export const plotFocus = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
