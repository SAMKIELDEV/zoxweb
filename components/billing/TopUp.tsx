"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type RefObject, type SubmitEvent } from "react";
import { useSWRConfig } from "swr";
import { payColumns } from "@/components/shell/layout";
import { Button } from "@/components/ui/Button";
import { RadioInput, radioLabelFocus } from "@/components/ui/RadioInput";
import { Segments } from "@/components/ui/Segments";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Swap } from "@/components/ui/Swap";
import { TextLink } from "@/components/ui/TextLink";
import { useHandOffFocus } from "@/hooks/useHandOffFocus";
import { usePackages } from "@/hooks/usePackages";
import { ACCOUNT_KEY } from "@/lib/api/account";
import { isApiError } from "@/lib/api/client";
import { createCheckout, getTransaction, transactionKey } from "@/lib/api/payments";
import type { Catalog, CreditPackage, Currency, PackageId, Tier, UsageTotal } from "@/lib/api/types";
import { openCheckoutOverlay } from "@/lib/checkoutOverlay";
import { cn } from "@/lib/cn";
import { creditCount, formatCount, formatMoney, isHigherTier, requestCount, tierLabel } from "@/lib/format";
import { paymentStatusPath } from "@/lib/paths";
import { PLAN_WORDS, WEB_SEARCH_CREDITS } from "@/lib/plans";
import { providerForCurrency } from "@/lib/purchases";
import { requestsLike } from "@/lib/usage";
import { WalletBar, beforeOutline } from "./WalletBar";

type Failure = "email" | "not-linked" | "out-of-step" | "too-many" | "unavailable" | "offline" | "bad-address";

function failureFor(error: unknown): Failure {
  if (!isApiError(error)) return "bad-address";
  if (error.status === 400) return "email";
  if (error.status === 403) return "not-linked";
  if (error.status === 409) return "out-of-step";
  if (error.status === 429) return "too-many";
  if (error.status === 0) return "offline";
  return "unavailable";
}

function failureCopy(failure: Failure, currency: Currency | null, usdOpen: boolean, ngnOpen: boolean): string {
  switch (failure) {
    case "email":
      return "Couldn't start checkout. Check that your SAMKIEL ID has a valid email, then try again.";
    case "not-linked":
      return "Connect WhatsApp before topping up.";
    case "out-of-step":
      return "That didn't go through cleanly. Try again.";
    case "too-many":
      return "You've started a few purchases in the last minute. Give it a minute, then try again.";
    case "offline":
      return "Couldn't reach Zox. Check your connection and try again.";
    case "bad-address":
      return "Checkout sent back an address we can't open. Try again.";
    case "unavailable":
      if (currency === "NGN" && usdOpen) return "Naira checkout isn't available right now. Try again shortly, or pay in US dollars.";
      if (currency === "USD" && ngnOpen) return "Dollar checkout isn't available right now. Try again shortly, or pay in naira.";
      return "Checkout isn't available right now. Try again shortly.";
  }
}

/** The pack's price in the chosen currency, falling back to dollars. */
function priceOf(pack: CreditPackage, currency: Currency | null): string {
  return currency === "NGN" && pack.amountNgn !== null
    ? formatMoney(pack.amountNgn, "NGN")
    : formatMoney(pack.amountUsd, "USD");
}

/** What a pack is worth in requests: this person's own when there are enough to go by, or else a price that never changes. */
function worth(credits: number, usage: UsageTotal[]): string {
  const like = requestsLike(credits, usage);
  return like ? `About ${requestCount(like)} like yours` : `Up to ${formatCount(Math.floor(credits / WEB_SEARCH_CREDITS))} web searches`;
}

/** Provider checkout pages are always https. Anything else is not opened. */
function httpsUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

/** A control under the dock on phones would have focus out of sight. This keeps the scroll clear of it. */
const clearOfDock = { scrollMarginBottom: "5rem" };

const rows = "divide-y divide-line border-y border-line";
const row = "flex items-center gap-4 px-3 py-3.5";
/** Beside the name, the price stands in the middle of the row. On phones it is on the first line, so the second has the whole width. */
const rowWords = "grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 sm:items-center";
const quiet = "text-sm text-pretty text-ink-2";
/** While a payment opens, what was chosen steps back. */
const stepsBack = "transition-opacity duration-(--dur-fast) ease-zox";

/**
 * The order. From 768px a raised card, beside the choices from 1280px and
 * under them below that, with the button beside the price while there is
 * room for both. On phones its frame falls away and only the dock is drawn,
 * held at the foot of the screen, with the notes under it. One set of
 * elements at every width, so there is one button and one summary.
 */
const order = "contents md:flex md:flex-col md:gap-4 md:rounded-lg md:border md:border-line md:bg-surface md:p-6 xl:sticky xl:top-8";
const dock =
  "flex flex-wrap items-center justify-between gap-x-3 gap-y-2 md:gap-y-4 xl:contents " +
  "max-md:sticky max-md:bottom-[max(0.75rem,env(safe-area-inset-bottom))] max-md:z-10 " +
  "max-md:rounded-lg max-md:border max-md:border-line max-md:bg-paper max-md:py-2.5 max-md:pr-2.5 max-md:pl-4 max-md:shadow-lift";
/** What just happened to the payment: across the top, and above the button where that is under the price. */
const news = "text-sm text-pretty max-xl:order-first max-xl:basis-full max-md:pt-0.5";

interface TopUpProps {
  /** What is in the wallet now. */
  credits: number;
  /** What this person's requests have cost so far. */
  usage: UsageTotal[];
  tier: Tier;
  /** Called with the reference of a purchase once it exists. */
  onStarted: (id: string) => void;
}

/**
 * Buying credits: pick a pack, pick a currency, pay in the provider's
 * checkout, which opens as a modal over this page (Paystack's popup for
 * naira, Bachs' overlay for dollars). If the modal can't open, for
 * example because a browser shield blocked the provider's script, the
 * page goes to the provider's checkout instead.
 *
 * Prices come from the backend, including a live naira price that the
 * backend re-quotes at checkout. Each pack and currency choice gets its
 * own checkout key, so pressing the button twice, or closing the modal and
 * pressing it again, resumes the same purchase and never starts a second.
 */
export function TopUp(props: TopUpProps) {
  const { catalog, error, isValidating, refresh } = usePackages(true);

  if (!catalog) {
    if (error && error.status !== 401) {
      return (
        <ErrorState
          message="Couldn't load the packs. Try again."
          onRetry={() => void refresh()}
          retrying={isValidating}
          className="border-y border-line"
        />
      );
    }
    return <TopUpSkeleton />;
  }
  if (catalog.packages.length === 0 || (!catalog.available.NGN && !catalog.available.USD)) {
    return <EmptyState message="Top-ups aren't open yet. Check back soon." className="border-y border-line" />;
  }
  return <TopUpForm {...props} catalog={catalog} checking={isValidating} onCheckRate={() => void refresh()} />;
}

interface TopUpFormProps extends TopUpProps {
  catalog: Catalog;
  /** The prices are being asked for again. */
  checking: boolean;
  onCheckRate: () => void;
}

function TopUpForm({ credits, usage, tier, onStarted, catalog, checking, onCheckRate }: TopUpFormProps) {
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const { packages, available } = catalog;

  const [packageId, setPackageId] = useState<PackageId | null>(null);
  const [pickedCurrency, setPickedCurrency] = useState<Currency | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  /** The purchase whose checkout modal was just closed without paying. */
  const [closedId, setClosedId] = useState<string | null>(null);
  const checkoutKey = useRef({ selection: "", value: "" });
  const alert = useRef<HTMLParagraphElement>(null);
  const payButton = useRef<HTMLButtonElement>(null);
  const currencies = useRef<HTMLDivElement>(null);

  // The button stays busy while the browser leaves for the provider (the
  // full-page fallback when the modal can't open). If the person comes
  // straight back, the browser may restore this page as it was, so release
  // the button then.
  useEffect(() => {
    const release = (event: PageTransitionEvent) => {
      if (event.persisted) setBusy(false);
    };
    window.addEventListener("pageshow", release);
    return () => window.removeEventListener("pageshow", release);
  }, []);

  useEffect(() => {
    if (failure) alert.current?.focus();
  }, [failure]);

  // The provider's window takes focus with it when it closes. Give it back to the button that opened it.
  useEffect(() => {
    if (closedId && document.activeElement === document.body) payButton.current?.focus({ preventScroll: true });
  }, [closedId]);

  const pack = packages.find((item) => item.id === packageId) ?? packages[0];
  const canPayIn = (code: Currency) => available[code] && (code === "USD" || pack.amountNgn !== null);
  // Naira first when it can be used; otherwise whichever currency works.
  const preferred = pickedCurrency ?? "NGN";
  const currency: Currency | null = canPayIn(preferred) ? preferred : canPayIn("USD") ? "USD" : canPayIn("NGN") ? "NGN" : null;
  const nairaRateMissing = available.NGN && packages.some((item) => item.amountNgn === null);
  const provider = currency ? providerForCurrency(currency) : null;

  /** A new choice is a new attempt: what was said about the last one no longer applies. */
  const clearNews = () => {
    setFailure(null);
    setClosedId(null);
  };

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currency || busy) return;

    const selection = `${pack.id}:${currency}`;
    if (checkoutKey.current.selection !== selection) {
      checkoutKey.current = { selection, value: crypto.randomUUID() };
    }

    setBusy(true);
    clearNews();
    try {
      const result = await createCheckout({ packageId: pack.id, currency, checkoutKey: checkoutKey.current.value });
      const id = result.transactionId;
      onStarted(id);
      // Have the purchase and its page ready while the person pays, so the page opens at once with all of it in place.
      router.prefetch(paymentStatusPath(id));
      void mutate(transactionKey(id), getTransaction(id), { revalidate: false, throwOnError: false });

      // A resumed purchase that is no longer waiting for payment, or one
      // with no checkout page yet: show its status, do not reopen checkout.
      if (!result.checkoutUrl || (result.status && result.status !== "pending")) {
        router.push(paymentStatusPath(id));
        return;
      }
      const url = httpsUrl(result.checkoutUrl);
      if (!url) throw new Error("Checkout address was not https");

      let outcome;
      try {
        outcome = await openCheckoutOverlay(url);
      } catch {
        // No modal for this checkout: go to the provider's page instead.
        window.location.assign(url);
        return;
      }
      if (outcome === "paid") {
        router.push(paymentStatusPath(id));
        return;
      }
      // Closed without paying. The checkout key is kept, so pressing the
      // button again reopens this same purchase.
      setClosedId(id);
      setBusy(false);
    } catch (caught) {
      // The purchase exists but its checkout is uncertain: follow it.
      if (isApiError(caught) && caught.transactionId) {
        router.push(paymentStatusPath(caught.transactionId));
        return;
      }
      const reason = failureFor(caught);
      if (reason === "out-of-step") checkoutKey.current = { selection: "", value: "" };
      if (reason === "not-linked") void mutate(ACCOUNT_KEY);
      setFailure(reason);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={payColumns}>
      <div className="min-w-0">
        <WalletBar have={credits} add={pack.credits} are="offered" />
        {/* Narrower than any phone, as when a page is zoomed in, the second one goes under the first. */}
        <p className="mt-2.5 mb-5.5 flex text-sm whitespace-nowrap text-ink-2 max-[20rem]:flex-wrap">
          <span className="min-w-max pr-4" style={beforeOutline(credits)}>
            <span className="font-medium tabular-nums text-ink">{formatCount(credits)}</span> now
          </span>
          <span className="flex-none">
            <span className="font-medium tabular-nums text-ink">{formatCount(credits + pack.credits)}</span> with this pack
          </span>
        </p>

        <fieldset disabled={busy} className={cn(stepsBack, busy && "opacity-40")}>
          <legend className="sr-only">Pack</legend>
          <div className={rows}>
            {packages.map((item) => (
              <label
                key={item.id}
                className={cn(
                  row,
                  "cursor-pointer transition-colors duration-(--dur-fast) ease-zox",
                  "has-[:checked]:bg-wash not-has-[:checked]:hover:bg-wash/50",
                  radioLabelFocus,
                )}
              >
                <RadioInput
                  name="package"
                  value={item.id}
                  checked={item.id === pack.id}
                  style={clearOfDock}
                  onChange={() => {
                    setPackageId(item.id);
                    clearNews();
                  }}
                />
                <span className={rowWords}>
                  <span className="text-base text-ink-2">
                    <span className="mr-0.5 font-display text-xl font-semibold tabular-nums text-ink">{formatCount(item.credits)}</span> credits
                  </span>
                  <span className="text-base font-medium tabular-nums text-ink sm:row-span-2">{priceOf(item, currency)}</span>
                  <span className={cn(quiet, "max-sm:col-span-2")}>{worth(item.credits, usage)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <PlanLine />

        <div ref={currencies} tabIndex={-1} className={cn("mt-6 outline-none", stepsBack, busy && "opacity-40")}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span aria-hidden="true" className="text-sm font-medium text-ink">
              Pay in
            </span>
            <Segments
              legend="Pay in"
              name="currency"
              value={currency}
              disabled={busy}
              options={[
                { value: "NGN", label: "Naira", disabled: !canPayIn("NGN") },
                { value: "USD", label: "US dollars", disabled: !canPayIn("USD") },
              ]}
              onChange={(code) => {
                setPickedCurrency(code);
                clearNews();
              }}
            />
          </div>
          {nairaRateMissing ? (
            <RateMissing currency={currency} checking={checking} onCheck={onCheckRate} focusAfter={currencies} />
          ) : (
            <p className={cn(quiet, twoLines)}>
              <Swap on={currency ?? "none"}>{currencyWords(currency, available)}</Swap>
            </p>
          )}
        </div>
      </div>

      <section aria-labelledby="order-heading" className={order}>
        <h3 id="order-heading" className="sr-only">
          Your order
        </h3>
        <div className={dock}>
          <div data-testid="checkout-summary">
            <p className="text-base text-ink md:text-sm md:text-ink-2">{creditCount(pack.credits)}</p>
            <p className="text-sm tabular-nums text-ink-2 md:mt-1 md:font-display md:text-xl md:font-semibold md:tracking-tight md:text-ink">
              {currency ? priceOf(pack, currency) : "Not available"}
            </p>
          </div>

          {failure ? (
            <p ref={alert} role="alert" tabIndex={-1} className={cn(news, "text-danger")}>
              {failureCopy(failure, currency, canPayIn("USD"), canPayIn("NGN"))}
            </p>
          ) : null}
          {!currency ? <p className={cn(news, "text-ink-2")}>This pack can&apos;t be paid for right now.</p> : null}
          {/* Kept in the page while empty, so a screen reader announces the line when it arrives. */}
          <div role="status" className={cn(news, "text-ink-2 empty:absolute")}>
            {closedId ? (
              <>
                Checkout closed. Continue to pick up where you left off. Already paid?{" "}
                <TextLink href={paymentStatusPath(closedId)} tone="ink">
                  Check this purchase
                </TextLink>
              </>
            ) : null}
          </div>

          <Button
            ref={payButton}
            type="submit"
            variant="primary"
            busy={busy}
            busyLabel={provider ? `Opening ${provider}` : "Opening checkout"}
            disabled={!currency}
            className="xl:w-full"
          >
            Continue<span className="max-md:sr-only"> to payment</span>
          </Button>
        </div>

        <div className={cn(quiet, "flex flex-col gap-3")}>
          <p>
            {isHigherTier(pack.id, tier) ? `This also moves you to the ${tierLabel(pack.id)} plan.` : `You stay on the ${tierLabel(tier)} plan.`}
          </p>
          <p>Any fee {provider ?? "the payment provider"} charges is added at checkout, and you see it before you pay.</p>
          <p>
            <TextLink href="/pricing" tone="ink">
              How credits work
            </TextLink>
          </p>
        </div>
      </section>
    </form>
  );
}

/** Two lines are kept for the words under the currencies, so nothing below them moves when they change. */
const twoLines = "mt-3 min-h-[2lh] max-w-[52ch]";

/** What to know about paying in this currency, and why the other one can't be picked. */
function currencyWords(currency: Currency | null, available: Catalog["available"]): string {
  if (currency === "USD") return available.NGN ? "US dollar prices are fixed." : "US dollar prices are fixed. Naira isn't available yet.";
  const moves = "Naira prices follow the live exchange rate, so the amount can shift slightly at checkout.";
  return available.USD ? moves : `${moves} US dollars aren't available yet.`;
}

interface RateMissingProps {
  currency: Currency | null;
  checking: boolean;
  onCheck: () => void;
  /** Takes focus when the rate is back and this goes. */
  focusAfter: RefObject<HTMLElement | null>;
}

/** Why naira can't be picked: its price is a live quote, and none came. */
function RateMissing({ currency, checking, onCheck, focusAfter }: RateMissingProps) {
  const block = useRef<HTMLDivElement>(null);
  useHandOffFocus(block, focusAfter);
  return (
    <div ref={block} className="mt-3 flex flex-col items-start gap-3">
      <p className={cn(quiet, "max-w-[52ch]")}>
        {currency === "USD"
          ? "The naira exchange rate isn't loading right now, so prices are in US dollars."
          : "The naira exchange rate isn't loading right now, so some prices can't be shown in naira."}
      </p>
      <Button variant="secondary" onClick={onCheck} busy={checking} busyLabel="Checking">
        Check the rate again
      </Button>
    </div>
  );
}

function PlanLine() {
  return <p className={cn(quiet, "mt-3.5 max-w-[64ch]")}>{PLAN_WORDS}</p>;
}

/** One line of text less 4px, given back under it, so that it stands apart from the line below. */
const halfGap = "mb-1 h-[calc(1lh-0.25rem)]";

/** Loading placeholder, line for line. What is the same for everyone is already there. */
export function TopUpSkeleton() {
  return (
    <div aria-hidden="true" className={payColumns}>
      <div className="min-w-0">
        <Skeleton className="h-6.5 w-1/3" />
        <Skeleton className="mt-2.5 mb-5.5 h-lh w-44 text-sm" />
        <div className={rows}>
          {[0, 1, 2].map((index) => (
            <div key={index} className={row}>
              <Skeleton className="size-5 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1">
                <Skeleton className={cn(halfGap, "w-28 text-xl")} />
                <Skeleton className="h-lh w-44 max-w-full text-sm" />
              </div>
              <Skeleton className="h-lh w-20 text-base" />
            </div>
          ))}
        </div>
        <PlanLine />
        <Skeleton className="mt-6 h-12.5 w-56 max-w-full rounded-md" />
        <div className={cn(quiet, twoLines)}>
          <Skeleton className="h-lh w-full" />
        </div>
      </div>
      <div className={order}>
        <div className={dock}>
          <div>
            <Skeleton className={cn(halfGap, "w-20 text-base md:text-sm")} />
            <Skeleton className="h-lh w-24 text-sm md:mt-1 md:w-32 md:text-xl" />
          </div>
          <Skeleton className="h-11 w-36 rounded-md md:w-48 xl:w-full" />
        </div>
        <div className={cn(quiet, "flex flex-col gap-3")}>
          <Skeleton className="h-lh w-52 max-w-full" />
          <Skeleton className="h-[2lh] w-full xl:h-[3lh]" />
          <Skeleton className="h-lh w-32" />
        </div>
      </div>
    </div>
  );
}
