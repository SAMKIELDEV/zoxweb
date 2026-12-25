"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { Swap } from "@/components/ui/Swap";
import { inkLinkClass } from "@/components/ui/TextLink";
import { useNow } from "@/hooks/useNow";
import type { Transaction, TransactionStatus } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatCount, formatWhen, isoTimestamp } from "@/lib/format";
import { isPaid, providerName, purchaseAmount } from "@/lib/purchases";
import { StatusMark } from "./StatusMark";

const slip = "rounded-lg border border-line bg-surface px-6 py-5.5";
const rows = "mt-1 divide-y divide-line text-sm";
const row = "flex items-baseline justify-between gap-4 py-2.75";

interface PurchaseSlipProps {
  id: string;
  transaction: Transaction;
  /** Paid, but the page has not said so yet: the slip waits for it, so both say it at once. */
  settling: boolean;
}

/** The purchase on paper: its details, and a receipt once it is paid. */
export function PurchaseSlip({ id, transaction, settling }: PurchaseSlipProps) {
  const now = useNow();
  const status = settling ? "pending" : transaction.status;
  const paid = isPaid(status);
  const title = paid ? "Receipt" : "Details";
  // Money may have moved for all of these. For the others it is only where the payment would have gone.
  const took = paid || status === "refunded" || status === "needs_review";
  const words = bankWords(status);

  return (
    <section aria-labelledby="slip-heading" className={slip}>
      <h2 id="slip-heading" className="text-lg font-semibold text-ink">
        <Swap on={title}>{title}</Swap>
      </h2>
      <dl className={cn(rows, words && "border-b border-line")}>
        <Row label="Credits">{formatCount(transaction.credits_added)}</Row>
        <Row label="Pack price">{purchaseAmount(transaction)}</Row>
        <Row label={took ? "Paid with" : "Checkout"}>{providerName(transaction.provider)}</Row>
        <Row label="Status">
          <Swap on={status}>
            <StatusMark status={status} tone="ink" />
          </Swap>
        </Row>
        <Row label="Started">
          <time dateTime={isoTimestamp(transaction.created_at)}>{formatWhen(transaction.created_at, now)}</time>
        </Row>
        <Reference id={id} />
      </dl>
      {words ? <p className="mt-3.5 animate-settle text-sm text-pretty text-ink-2">{words}</p> : null}
    </section>
  );
}

/** What a bank statement may say about it, once it has ended either way. */
function bankWords(status: TransactionStatus): string | null {
  if (isPaid(status)) return "Your bank may show a little more. That is the payment provider's fee.";
  if (status === "failed" || status === "expired") return "If your bank shows a charge, ask us about this purchase.";
  return null;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={row}>
      <dt className="text-ink-2">{label}</dt>
      <dd className="text-right tabular-nums text-ink">{children}</dd>
    </div>
  );
}

/** How long "Copied" stands in for "Copy". */
const COPIED_MS = 1800;

/** The reference is what to quote to us or to the provider. It is long, so it has a line of its own, with Copy beside its name. */
function Reference({ id }: { id: string }) {
  const code = useRef<HTMLSpanElement>(null);
  const [answer, setAnswer] = useState<"copied" | "failed" | null>(null);
  useEffect(() => {
    if (answer !== "copied") return;
    const timer = window.setTimeout(() => setAnswer(null), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [answer]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      setAnswer("copied");
    } catch {
      // No clipboard to write to. Selecting it leaves one step to do by hand.
      if (code.current) window.getSelection()?.selectAllChildren(code.current);
      setAnswer("failed");
    }
  }

  return (
    <div className="py-2.75">
      <dt className="text-ink-2">Reference</dt>
      <dd className="relative text-ink">
        {/* 44px to touch, and no taller than the line it stands on. */}
        <button
          type="button"
          onClick={() => void copy()}
          aria-label="Copy the reference"
          className={cn(inkLinkClass, "absolute right-0 -top-8.25 flex h-11 items-center rounded-sm")}
        >
          <Swap on={answer ?? "copy"}>{answer === "copied" ? "Copied" : answer === "failed" ? "Selected" : "Copy"}</Swap>
        </button>
        <span ref={code} className="mt-0.5 block break-all tabular-nums select-all">
          {id}
        </span>
        <span role="status" className="sr-only">
          {answer === "copied" ? "Reference copied." : answer === "failed" ? "Couldn't copy it. It is selected, so copy it by hand." : ""}
        </span>
      </dd>
    </div>
  );
}

/** Loading placeholder, row for row. */
export function PurchaseSlipSkeleton() {
  return (
    <div aria-hidden="true" className={slip}>
      <Skeleton className="h-lh w-20 text-lg" />
      <div className={rows}>
        {["w-8", "w-20", "w-16", "w-18", "w-28"].map((width) => (
          <div key={width} className={row}>
            <Skeleton className="h-lh w-16" />
            <Skeleton className={cn("h-lh", width)} />
          </div>
        ))}
        <div className="py-2.75">
          <Skeleton className="h-lh w-18" />
          <Skeleton className="mt-0.5 h-lh w-full" />
        </div>
      </div>
    </div>
  );
}
