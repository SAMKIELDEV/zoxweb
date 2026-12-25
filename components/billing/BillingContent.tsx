"use client";

import { useRef, useState } from "react";
import { NotLinked } from "@/components/account/NotLinked";
import { pageBlocks } from "@/components/shell/layout";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { Figure, Figures, FiguresSkeleton } from "@/components/ui/Figures";
import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { TextLink } from "@/components/ui/TextLink";
import { useAccount } from "@/hooks/useAccount";
import { useHandOffFocus } from "@/hooks/useHandOffFocus";
import { useNow } from "@/hooks/useNow";
import { useSettle } from "@/hooks/useSettle";
import type { LinkedSnapshot, Transaction } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { creditCount, formatCount, formatWhenInline, tierLabel } from "@/lib/format";
import { paymentStatusPath } from "@/lib/paths";
import { FREE_DAILY_CREDITS } from "@/lib/pricing";
import { purchaseAmount, waitingPurchase } from "@/lib/purchases";
import { splitBalance } from "@/lib/wallet";
import { TopUp, TopUpSkeleton } from "./TopUp";
import { TransactionList, TransactionListSkeleton } from "./TransactionList";

/**
 * Billing, in each of its states:
 * - loading: skeletons in the final layout
 * - failed: one line and a retry
 * - not linked: credits belong to a WhatsApp number, so the way forward
 *   is linking one; prices are not fetched
 * - linked: what is in the wallet, a note when a purchase is still waiting
 *   for its payment, the packs with the order beside them, then past
 *   purchases
 * A closed account (403) renders nothing here; the shell already says why.
 */
export function BillingContent() {
  const { snapshot, error, isValidating, refresh } = useAccount();
  const settle = useSettle(snapshot !== undefined);

  if (!snapshot) {
    if (error?.status === 403) return null;
    if (error && error.status !== 401) {
      return (
        <ErrorState
          message="Couldn't load your billing details. Try again."
          onRetry={() => void refresh()}
          retrying={isValidating}
          className="border-y border-line"
        />
      );
    }
    return (
      <LoadingRegion label="Loading billing" className={pageBlocks}>
        <FiguresSkeleton
          widths={[
            ["w-26", "w-20"],
            ["w-17", "w-14"],
            ["w-19", "w-12"],
            ["w-7", "w-18"],
          ]}
        />
        <div>
          <Skeleton className="mb-4 h-lh w-20 text-lg" />
          <TopUpSkeleton />
        </div>
        <TransactionListSkeleton />
      </LoadingRegion>
    );
  }

  if (!snapshot.linked) {
    return <NotLinked body="Credits belong to a WhatsApp number. Link yours, then come back to top up." />;
  }

  return <LinkedBilling snapshot={snapshot} settle={settle} />;
}

function LinkedBilling({ snapshot, settle }: { snapshot: LinkedSnapshot; settle: string | undefined }) {
  const { wallet, account, usage, transactions } = snapshot;
  const { free, permanent } = splitBalance(wallet);
  const now = useNow();

  /** Purchases started since this page was opened. The form speaks of those, so the note does not. */
  const [startedHere, setStartedHere] = useState<string[]>([]);
  const waiting = waitingPurchase(transactions, startedHere);

  return (
    <div className={cn(pageBlocks, settle)}>
      <Figures>
        <Figure label="Credits available" lead>
          <span data-testid="billing-balance" data-value={wallet.credits}>
            <AnimatedNumber value={wallet.credits} />
          </span>
        </Figure>
        <Figure label="Free today" after={`of ${FREE_DAILY_CREDITS}`}>
          {formatCount(Math.min(free, FREE_DAILY_CREDITS))}
        </Figure>
        <Figure label="Carries over">{formatCount(permanent)}</Figure>
        <Figure label="Plan">{tierLabel(account.tier)}</Figure>
      </Figures>
      {waiting ? <WaitingNote key={waiting.id} purchase={waiting} now={now} /> : null}
      <section aria-labelledby="top-up-heading">
        <h2 id="top-up-heading" className="mb-4 text-lg font-semibold text-ink">
          Top up
        </h2>
        <TopUp credits={wallet.credits} usage={usage} tier={account.tier} onStarted={(id) => setStartedHere((ids) => [...ids, id])} />
      </section>
      <TransactionList transactions={transactions} now={now} />
    </div>
  );
}

/** A purchase from before that is still waiting. Said once, above the packs, so nobody pays for the same credits twice. */
function WaitingNote({ purchase, now }: { purchase: Transaction; now: Date }) {
  const note = useRef<HTMLParagraphElement>(null);
  // It goes when the payment is confirmed, which can be while its link has focus.
  useHandOffFocus(note);
  return (
    <p ref={note} data-testid="waiting-note" className="border-l-2 border-warning py-0.5 pl-4 text-base text-ink-2">
      <span className="font-medium text-ink">
        {creditCount(purchase.credits_added)} for {purchaseAmount(purchase)}
      </span>
      , started {formatWhenInline(purchase.created_at, now)}, is still waiting. If you already paid, don&apos;t pay again.{" "}
      <TextLink href={paymentStatusPath(purchase.id)} prefetch>
        Check this purchase
      </TextLink>
    </p>
  );
}
