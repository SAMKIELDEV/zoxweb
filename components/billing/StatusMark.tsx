import { markPaint } from "@/components/usage/kinds";
import type { TransactionStatus } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { statusTone, statusWord } from "@/lib/purchases";

const dot = {
  positive: "bg-positive",
  warning: "bg-warning",
  danger: "bg-danger",
  neutral: "bg-track",
} as const;

/**
 * A purchase's status: a small dot in its status color, then the word.
 * The word carries the meaning; the dot only repeats it. Text is never in
 * a status color, since `warning` is a mark color only (DESIGN.md section 2):
 * `ink-2` in a list, `ink` where the status is the answer to a label.
 */
export function StatusMark({ status, tone = "quiet" }: { status: TransactionStatus; tone?: "quiet" | "ink" }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-sm", tone === "ink" ? "text-ink" : "text-ink-2")}>
      <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", markPaint, dot[statusTone(status)])} />
      {statusWord(status)}
    </span>
  );
}
