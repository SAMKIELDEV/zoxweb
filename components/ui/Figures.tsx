import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Skeleton } from "./Skeleton";

/** One row of figures between hairlines, not a row of cards. */
const row = "flex flex-wrap items-end gap-x-10 gap-y-4 border-y border-line py-5";
/** The figure that leads: the page's largest number. On phones it takes a line of its own. */
const leading = "basis-full sm:basis-auto";
const leadSize = "font-display text-2xl font-semibold tracking-tight";
const size = "text-xl font-medium";

/** What a page adds up to, on Usage and on Billing. The first figure leads. */
export function Figures({ children }: { children: ReactNode }) {
  return <dl className={row}>{children}</dl>;
}

interface FigureProps {
  label: string;
  children: ReactNode;
  lead?: boolean;
  /** A word or two after the figure, smaller: "of 15". */
  after?: string;
}

export function Figure({ label, children, lead = false, after }: FigureProps) {
  return (
    <div className={cn(lead && leading)}>
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className="mt-1 text-ink">
        <span className={cn("tabular-nums", lead ? leadSize : size)}>{children}</span>
        {after ? <span className="text-base text-ink-2"> {after}</span> : null}
      </dd>
    </div>
  );
}

/**
 * Loading placeholder: the labels with their figures, each as tall as the
 * real one. Pass the width of each label and of its figure, the leading one
 * first. Keep them close to the real ones: wider, and on phones they wrap
 * where the real ones do not.
 */
export function FiguresSkeleton({ widths }: { widths: [label: string, figure: string][] }) {
  return (
    <div aria-hidden="true" className={row}>
      {widths.map(([label, figure], index) => (
        <div key={index} className={cn(index === 0 && leading)}>
          <Skeleton className={cn("h-lh text-sm", label)} />
          <Skeleton className={cn("mt-1 h-lh", index === 0 ? "text-2xl" : "text-xl", figure)} />
        </div>
      ))}
    </div>
  );
}
