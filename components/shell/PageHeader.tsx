import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { BarTitle } from "./BarTitle";

interface PageHeaderProps {
  /** The page's one h1. */
  title: string;
  /** One short line under the title, in `ink-2`. */
  subtitle?: ReactNode;
  /** At most one action, to the right of the title; under it, at full width, on phones. */
  action?: ReactNode;
  /**
   * A control that changes the whole page, such as Usage's period: to the
   * right of the title, and under it at full width on phones, where the two
   * do not fit side by side.
   */
  controls?: ReactNode;
}

/**
 * The top of every dashboard page, inside the content area (DESIGN.md,
 * "Dashboard shell"): the serif title, an optional one-line subtitle, and
 * at most one primary action. It renders in every state of the page, so
 * the title is there while the content loads or fails.
 */
export function PageHeader({ title, subtitle, action, controls }: PageHeaderProps) {
  return (
    <header className={cn("mb-10 flex flex-col gap-4 sm:flex-row sm:justify-between md:mb-12", controls ? "sm:items-end" : "sm:items-center")}>
      <div className="min-w-0">
        <h1 className="font-display text-xl font-semibold tracking-tight text-ink md:text-2xl">{title}</h1>
        <BarTitle title={title} />
        {subtitle ? <div className="mt-2 max-w-[60ch] text-base text-ink-2">{subtitle}</div> : null}
      </div>
      {action ? <div className="flex flex-col sm:shrink-0">{action}</div> : null}
      {controls ? <div className="sm:shrink-0">{controls}</div> : null}
    </header>
  );
}
