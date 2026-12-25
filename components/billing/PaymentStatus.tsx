"use client";

import { useEffect, useState, type ReactNode } from "react";
import { payColumns } from "@/components/shell/layout";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { ButtonLink } from "@/components/ui/Button";
import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { Swap } from "@/components/ui/Swap";
import { useAccount } from "@/hooks/useAccount";
import { useSettle } from "@/hooks/useSettle";
import { useTransactionStatus, type PurchasePhase } from "@/hooks/useTransactionStatus";
import type { LinkedSnapshot, Tier, Transaction } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { creditCount, formatCount, isHigherTier, tierLabel } from "@/lib/format";
import { motionReduced } from "@/lib/motion";
import { askAboutPurchasePath } from "@/lib/paths";
import { isPaid } from "@/lib/purchases";
import { WHATSAPP_URL } from "@/lib/site";
import { requestsLike } from "@/lib/usage";
import { PurchaseSlip, PurchaseSlipSkeleton } from "./PurchaseSlip";
import { WalletBar, beforeOutline, type CreditsAre } from "./WalletBar";

const BILLING = "/dashboard/billing";

/** Room for the longest of the words that can take each other's place here, so the bar under them stays where it is. */
const leadRoom = "min-h-31.5 md:min-h-24.5";
/** Two buttons, one over the other on phones. */
const actionRoom = "mt-6 flex flex-col gap-3 max-sm:min-h-25 sm:flex-row sm:flex-wrap";

interface PaymentStatusProps {
  /** The purchase reference from the URL. */
  id: string;
  /**
   * True when the provider's cancel link brought the person here. It only
   * changes the wording while the purchase is still pending. It is never
   * treated as proof of anything: the status still comes from the backend.
   */
  cancelled?: boolean;
}

/**
 * One purchase: how it stands, what it did to the wallet, and its details.
 * The payment provider sends people back to this page, and it keeps asking
 * the backend until the purchase settles. Query parameters on the return
 * URL are ignored, so a forged "?status=succeeded" changes nothing.
 *
 * Coming from Billing, the wallet's bar travels here with the credits still
 * an outline. Once they are in the wallet the outline fills, and the
 * balance turns a beat later.
 */
export function PaymentStatus({ id, cancelled = false }: PaymentStatusProps) {
  const { snapshot, error: accountError } = useAccount();
  const account = snapshot?.linked ? snapshot : undefined;
  const { transaction, phase, watched, isChecking, checkAgain } = useTransactionStatus(
    id,
    account?.transactions.find((item) => item.id === id),
  );
  // The wallet's part of the page needs the account too, so both are waited for. A failure of the account alone only leaves that part out.
  const accountAnswered = snapshot !== undefined || accountError !== undefined;
  const ready = transaction !== undefined && accountAnswered;
  const settle = useSettle(ready);

  if (phase === "closed" || accountError?.status === 403) return null;
  // The backend finds no purchases on a closed account either, so the account has to answer first.
  if (phase === "not-found" && accountAnswered) return <NotFound id={id} />;
  if (phase === "error") {
    return (
      <ErrorState
        message="Couldn't check this purchase. If you already paid, don't pay again. Try again."
        onRetry={checkAgain}
        retrying={isChecking}
        className="border-y border-line"
      />
    );
  }
  if (!ready || !transaction) return <PurchaseSkeleton />;
  return <Purchase id={id} transaction={transaction} phase={phase} watched={watched} left={cancelled} account={account} settle={settle} />;
}

interface PurchaseProps {
  id: string;
  transaction: Transaction;
  phase: PurchasePhase;
  watched: boolean;
  /** The person came back through the provider's cancel link. */
  left: boolean;
  /** Undefined when the account could not be read, or has no number linked. */
  account: LinkedSnapshot | undefined;
  settle: string | undefined;
}

function Purchase({ id, transaction, phase, watched, left, account, settle }: PurchaseProps) {
  const added = transaction.credits_added;
  const { before, now, moved } = useWalletAround(id, added, phase === "arrived", account);
  const are = creditsAre(phase, watched);
  const leftUnpaid = left && phase === "confirming" && transaction.status === "pending";

  return (
    <div className={cn(payColumns, settle)}>
      <div className="min-w-0">
        {/* A polite live region: the words change as the purchase settles. */}
        <div role="status" className={cn(are && leadRoom)}>
          <Swap on={leftUnpaid ? "left" : phase} move="rise">
            {phase === "arrived" || phase === "paid" ? (
              <Lead title={<Gained credits={added} />}>{phase === "arrived" ? arrivedWords(added, account, moved) : "This purchase is complete. Credits you buy never expire."}</Lead>
            ) : leftUnpaid ? (
              <Lead title="You left before paying">No credits were added. If you did pay, stay here and this page will catch up.</Lead>
            ) : (
              <Lead title={WORDS[phase]?.title}>{WORDS[phase]?.body}</Lead>
            )}
          </Swap>
        </div>

        {are && before !== undefined ? (
          <div className="mt-6.5">
            <p className="mb-1 flex text-sm text-ink-2" aria-hidden="true">
              <span style={beforeOutline(before)} />
              <span
                className={cn("flex-none transition-opacity duration-(--dur-base) ease-zox", (are === "arrived" || are === "gone") && "opacity-0")}
              >
                {creditCount(added)}
              </span>
            </p>
            <WalletBar have={before} add={added} are={are} />
            <Balance credits={now ?? before} known={are !== "arrived" || now !== undefined} />
          </div>
        ) : null}

        <Actions phase={phase} id={id} />
      </div>
      <PurchaseSlip id={id} transaction={transaction} settling={phase === "confirming"} />
    </div>
  );
}

const WORDS: Partial<Record<PurchasePhase, { title: string; body: string }>> = {
  confirming: { title: "Confirming your purchase", body: "This usually takes a few seconds. You can leave this page." },
  waiting: {
    title: "Not confirmed yet",
    body: "If you already paid, don't pay again. Your credits arrive by themselves once it's confirmed.",
  },
  unpaid: { title: "Nothing was added to your wallet", body: "This payment didn't complete." },
  review: {
    title: "We're checking this purchase",
    body: "It needs a closer look on our side. Until that's done, don't pay again for the same pack.",
  },
  refunded: { title: "This purchase was refunded", body: "If something about it looks wrong, ask us." },
};

/** The bar is for credits on the move. A purchase that settled before this visit has none. */
function creditsAre(phase: PurchasePhase, watched: boolean): CreditsAre | null {
  if (phase === "confirming" || phase === "waiting") return "coming";
  if (phase === "arrived") return "arrived";
  return phase === "unpaid" && watched ? "gone" : null;
}

function arrivedWords(added: number, account: LinkedSnapshot | undefined, moved: Tier | undefined): string {
  const like = account ? requestsLike(added, account.usage) : null;
  const more = like ? `About ${formatCount(like)} more ${like === 1 ? "request" : "requests"} like yours` : "They're in your wallet";
  return `${more}${moved ? `, and you're on ${tierLabel(moved)} now` : ""}.`;
}

function Lead({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <>
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      <p className="mt-2 max-w-[52ch] text-base text-pretty text-ink-2">{children}</p>
    </>
  );
}

function Gained({ credits }: { credits: number }) {
  return (
    <>
      <span className="text-3xl tracking-tight tabular-nums">+{formatCount(credits)}</span>{" "}
      <span className="font-sans text-lg font-normal tracking-normal text-ink-2">{credits === 1 ? "credit" : "credits"}</span>
    </>
  );
}

/**
 * The wallet on both sides of this purchase. `before` follows the balance
 * for as long as the credits are not in it, and stays put once they are.
 * `now` is the backend's own new balance, never a sum done here: an invite
 * bonus can come in with the same payment. `moved` is the plan it moved the
 * account to.
 */
function useWalletAround(id: string, added: number, arrived: boolean, account: LinkedSnapshot | undefined) {
  const credits = account?.wallet.credits;
  const tier = account?.account.tier;
  const within = isPaid(account?.transactions.find((item) => item.id === id)?.status);

  const [seen, setSeen] = useState<{ credits: number; tier: Tier } | null>(null);
  if (credits !== undefined && tier && !within && !arrived && (seen === null || (seen.credits !== credits && credits < seen.credits + added))) {
    setSeen({ credits, tier });
  }

  return {
    // Already paid when the page opened: take the credits off again.
    before: seen?.credits ?? (credits === undefined ? undefined : Math.max(0, credits - added)),
    now: arrived && within ? credits : undefined,
    moved: arrived && within && seen && tier && isHigherTier(tier, seen.tier) ? tier : undefined,
  };
}

/** How long after the bar starts to fill the balance turns. */
const BEAT_MS = 200;

/** The balance under the bar. While a new one is still on its way there is only its room. */
function Balance({ credits, known }: { credits: number; known: boolean }) {
  const [shown, setShown] = useState(credits);
  useEffect(() => {
    if (shown === credits) return;
    const timer = window.setTimeout(() => setShown(credits), motionReduced() ? 0 : BEAT_MS);
    return () => window.clearTimeout(timer);
  }, [shown, credits]);

  return (
    <p data-testid="new-balance" data-value={shown} className={cn("mt-2.5 text-base text-ink-2", !known && "invisible")}>
      <AnimatedNumber value={shown} className="mr-0.5 font-display text-xl font-semibold tracking-tight text-ink" /> {shown === 1 ? "credit" : "credits"} now
    </p>
  );
}

/**
 * What to do next, one main thing at most. "Back to Billing" keeps its key,
 * so a keyboard user who is on it stays on it when the purchase settles.
 */
function Actions({ phase, id }: { phase: PurchasePhase; id: string }) {
  const back = (variant: "secondary" | "quiet" | "primary") => (
    <ButtonLink key="billing" href={BILLING} prefetch variant={variant}>
      {phase === "unpaid" ? "Start again" : "Back to Billing"}
    </ButtonLink>
  );
  const ask = (variant: "secondary" | "quiet") => (
    <ButtonLink key="ask" href={askAboutPurchasePath(id)} variant={variant}>
      Ask about this purchase
    </ButtonLink>
  );

  let actions: ReactNode[];
  if (phase === "confirming") actions = [back("secondary")];
  else if (phase === "arrived") {
    actions = WHATSAPP_URL
      ? [
          <ButtonLink key="whatsapp" href={WHATSAPP_URL} external variant="primary">
            Open WhatsApp
          </ButtonLink>,
          back("secondary"),
        ]
      : [back("primary")];
  } else if (phase === "unpaid") actions = [back("primary"), ask("secondary")];
  else if (phase === "waiting" || phase === "review") actions = [ask("secondary"), back("quiet")];
  else actions = [back("secondary"), ask("quiet")];

  return <div className={actionRoom}>{actions}</div>;
}

function NotFound({ id }: { id: string }) {
  return (
    <section aria-labelledby="purchase-heading" className="max-w-160">
      <h2 id="purchase-heading" className="text-xl font-semibold text-ink">
        We can&apos;t find that purchase
      </h2>
      <p className="mt-2 max-w-[52ch] text-base text-ink-2">
        It isn&apos;t on this account. Check that you&apos;re signed in with the SAMKIEL ID you paid with.
      </p>
      <p className="mt-6 text-sm text-ink-2">
        Reference: <span className="break-all text-ink select-all">{id}</span>
      </p>
      <ButtonLink href={BILLING} variant="secondary" className="mt-6 w-full sm:w-auto">
        Back to Billing
      </ButtonLink>
    </section>
  );
}

/** Loading placeholder, laid out like a purchase that is being confirmed. */
function PurchaseSkeleton() {
  return (
    <LoadingRegion label="Loading this purchase" className={payColumns}>
      <div className="min-w-0">
        <div className={leadRoom}>
          <Skeleton className="h-lh w-72 max-w-full text-xl" />
          <Skeleton className="mt-2 h-lh w-104 max-w-full text-base" />
        </div>
        <div className="mt-6.5">
          <div className="mb-1 h-lh text-sm" />
          <Skeleton className="h-6.5 w-1/3" />
          <Skeleton className="mt-2.5 h-lh w-36 text-xl" />
        </div>
        <div className={actionRoom}>
          <Skeleton className="h-11 rounded-md sm:w-36" />
        </div>
      </div>
      <PurchaseSlipSkeleton />
    </LoadingRegion>
  );
}
