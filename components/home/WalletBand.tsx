import { Fragment } from "react";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { ButtonLink } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Swap } from "@/components/ui/Swap";
import type { Activity, Wallet } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatCount, formatWhenInline, isToday } from "@/lib/format";
import { FREE_DAILY_CREDITS } from "@/lib/pricing";
import type { UsageKind } from "@/lib/usageCharts";
import { nextFreeRefill, spentFreeCredits, spentSummary, splitBalance } from "@/lib/wallet";
import { CreditMarks } from "./CreditMarks";

/** Balance, today's free credits, Top up: between two hairlines, stacked on phones. Under 1280px the marks need the room more than the gaps do. */
const band =
  "grid gap-7 border-y border-line py-5.5 md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-start md:gap-x-10 md:py-6.5 xl:gap-x-18";
const small = "text-sm text-ink-2";
const figure = "font-medium tabular-nums text-ink";
/** Where the words under the marks can need two lines, both are always kept, so nothing below moves when the words change. */
const twoLines = "max-[30rem]:min-h-[2lh] md:max-xl:min-h-[2lh]";
/** Beside the balance, Top up stands level with the number, whatever the lines under it do. */
const topUp = "w-full md:mt-10 md:w-auto";

/** What today's free credits went on, and when they are all back: a sentence each. */
function todayWords({ wallet, recent, now }: { wallet: Wallet; recent: Activity[]; now: Date }, spent: UsageKind[]): string[] {
  if (spent.length === 0) {
    // They come back 24 hours after the last time, so often in the middle of a day that already has requests.
    const usedToday = recent.some((item) => item.credits_charged > 0 && isToday(item.created_at, now));
    return [usedToday ? `All ${FREE_DAILY_CREDITS} came back ${formatWhenInline(wallet.last_free_grant_at, now)}.` : "Nothing used yet today."];
  }
  const summary = spentSummary(spent);
  let went = summary ? "Used so far" : `${spent.length} used so far`;
  // With no requests at all, nothing was used: a number linked again after its data was deleted starts at zero until the next refill.
  if (spent.length >= FREE_DAILY_CREDITS) went = recent.length === 0 ? "None right now" : "All used";
  const refill = nextFreeRefill(wallet);
  return [`${went}${summary ? `: ${summary}` : ""}.`, ...(refill ? [`Back to ${FREE_DAILY_CREDITS} ${formatWhenInline(refill, now)}.`] : [])];
}

interface WalletBandProps {
  wallet: Wallet;
  recent: Activity[];
  now: Date;
  /** Top up is the page's main button when the balance is low. */
  low: boolean;
}

/**
 * The wallet: how many credits there are, how today's free ones went, and
 * the way to more. Of all its figures only the balance turns over, since
 * it is the one the backend changed; the rest follow from it.
 */
export function WalletBand({ wallet, recent, now, low }: WalletBandProps) {
  const { permanent } = splitBalance(wallet);
  const spent = spentFreeCredits(wallet, recent);
  const today = todayWords({ wallet, recent, now }, spent);
  const one = permanent === 1;

  return (
    <section aria-labelledby="balance-heading" className={band}>
      <div>
        <h2 id="balance-heading" className="font-sans text-sm font-normal tracking-normal text-ink-2">
          Credits available
        </h2>
        <p data-testid="balance" data-value={wallet.credits} className="mt-2 mb-2.5 font-display text-3xl font-semibold tracking-tight text-ink">
          <AnimatedNumber value={wallet.credits} />
        </p>
        <p className={small}>
          {permanent > 0 ? (
            <>
              <span className={figure}>{formatCount(permanent)}</span> {one ? "carries over and never expires" : "carry over and never expire"}
            </>
          ) : (
            "Credits you buy never expire"
          )}
        </p>
      </div>

      <div className="min-w-0">
        <p className={small}>
          Free today:{" "}
          <span className={figure}>
            {FREE_DAILY_CREDITS - spent.length} of {FREE_DAILY_CREDITS}
          </span>
        </p>
        {/* Beside the balance the marks stand on the same line as its digits, so both columns read as one row. */}
        <div className="my-2.5 md:mt-2 md:flex md:h-16 md:items-end md:pb-2.25">
          <CreditMarks spent={spent} />
        </div>
        <p className={cn(small, twoLines)}>
          <Swap on={today.join(" ")}>
            {today.map((words, place) => (
              // In a block of its own each sentence starts a new line before it breaks in the middle.
              <Fragment key={place}>
                {place > 0 ? " " : null}
                <span className="inline-block">{words}</span>
              </Fragment>
            ))}
          </Swap>
        </p>
      </div>

      <ButtonLink href="/dashboard/billing" prefetch variant={low ? "primary" : "secondary"} className={topUp}>
        Top up
      </ButtonLink>
    </section>
  );
}

/** Loading placeholder, line for line. */
export function WalletBandSkeleton() {
  return (
    <div aria-hidden="true" className={band}>
      <div>
        <Skeleton className="h-lh w-28 text-sm" />
        <Skeleton className="mt-2 mb-2.5 h-lh w-32 text-3xl" />
        <Skeleton className="h-lh w-48 text-sm" />
      </div>
      <div className="min-w-0">
        <Skeleton className="h-lh w-32 text-sm" />
        <Skeleton className="my-2.5 h-10 w-full max-w-103 md:mt-5.75 md:mb-4.75 md:max-w-65.5" />
        <div className={cn(small, twoLines)}>
          <Skeleton className="h-lh w-80 max-w-full" />
        </div>
      </div>
      <Skeleton className="h-11 w-full rounded-md md:mt-10 md:w-22" />
    </div>
  );
}
