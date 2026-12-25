"use client";

import { useEffect, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { ACCOUNT_KEY } from "@/lib/api/account";
import { isApiError, type ApiError } from "@/lib/api/client";
import { getTransaction, transactionKey } from "@/lib/api/payments";
import type { Transaction, TransactionLookup } from "@/lib/api/types";
import { parseTimestamp } from "@/lib/format";
import { isPaid, isSettled } from "@/lib/purchases";
import { keepTrying } from "./keepTrying";

/** How often to ask while the payment is being confirmed, which mostly takes seconds. */
const POLL_MS = 2500;
/** After this long it is not a matter of seconds any more. The page says so, and asks less often. */
const SECONDS_MS = 60_000;
const SLOW_POLL_MS = 10_000;
/** After an answer that failed. */
const RETRY_MS = 5000;
/** A purchase started this recently is one the person has just made, wherever they come from. */
const FRESH_MS = 30 * 60_000;
/** How long good news waits for the new balance to go with it. */
const LANDING_MS = 4000;

/**
 * What the Purchase page should say.
 * - loading:    nothing is known yet
 * - confirming: just made, and the payment is being confirmed
 * - waiting:    still not confirmed after a minute, or made a while ago
 * - arrived:    paid just now, or while this page watched
 * - paid:       paid before
 * - review:     the backend flagged it for a manual check
 * - unpaid:     failed or expired; no credits were added
 * - refunded:   marked refunded
 * - not-found:  no such purchase on this account
 * - closed:     the account can't be used; the shell says so
 * - error:      the status could not be fetched
 */
export type PurchasePhase =
  | "loading"
  | "confirming"
  | "waiting"
  | "arrived"
  | "paid"
  | "review"
  | "unpaid"
  | "refunded"
  | "not-found"
  | "closed"
  | "error";

/**
 * Follows one purchase until it settles.
 *
 * Credits are added by the payment provider's signed webhook, never by the
 * redirect back to this site, so nothing in the URL is trusted: the only
 * source of truth is the purchase's status from the backend. It is asked
 * for every few seconds, then less often, for as long as the page is open
 * and in sight. `listed` is the account's own copy of the purchase, when
 * it has one: with it the page opens at once.
 *
 * When the credits land the account is read again, so that the balance and
 * the plan are right everywhere, and only then does the phase change: the
 * good news and the new balance belong together.
 */
export function useTransactionStatus(id: string, listed: Transaction | undefined) {
  const { mutate: mutateGlobal } = useSWRConfig();
  const [slow, setSlow] = useState(false);

  const { data, error, isValidating, mutate } = useSWR<TransactionLookup, ApiError>(transactionKey(id), () => getTransaction(id), {
    refreshInterval: (latest) => (isSettled(latest?.transaction.status) ? 0 : slow ? SLOW_POLL_MS : POLL_MS),
    refreshWhenHidden: false,
    revalidateOnFocus: true,
    dedupingInterval: 1000,
    // 401 is on its way to sign-in; 403 and 404 will not change by asking again.
    shouldRetryOnError: (failure) => !(isApiError(failure) && [401, 403, 404].includes(failure.status)),
    onErrorRetry: keepTrying(RETRY_MS),
  });

  // The account and this lookup are read at different moments. Settled is the later news of the two.
  const looked = data?.transaction;
  const transaction = isSettled(listed?.status) && !isSettled(looked?.status) ? listed : (looked ?? listed);
  const paid = isPaid(transaction?.status);
  const settled = isSettled(transaction?.status);

  // How things stood when the page first knew the purchase.
  const [first, setFirst] = useState<{ fresh: boolean; paid: boolean; settled: boolean } | null>(null);
  if (transaction && !first) {
    const started = parseTimestamp(transaction.created_at)?.getTime() ?? 0;
    setFirst({ fresh: Date.now() - started < FRESH_MS, paid, settled });
  }
  const news = paid && first !== null && (first.fresh || !first.paid);

  useEffect(() => {
    if (settled || slow) return;
    const timer = window.setTimeout(() => setSlow(true), SECONDS_MS);
    return () => window.clearTimeout(timer);
  }, [settled, slow]);

  const [landed, setLanded] = useState(false);
  useEffect(() => {
    if (!news) return;
    let here = true;
    const land = () => {
      if (here) setLanded(true);
    };
    const timer = window.setTimeout(land, LANDING_MS);
    void mutateGlobal(ACCOUNT_KEY).then(land, land);
    return () => {
      here = false;
      window.clearTimeout(timer);
    };
  }, [news, mutateGlobal]);

  let phase: PurchasePhase;
  if (error?.status === 403) phase = "closed";
  else if (transaction) {
    if (news) phase = landed ? "arrived" : "confirming";
    else if (paid) phase = "paid";
    else if (transaction.status === "needs_review") phase = "review";
    else if (transaction.status === "refunded") phase = "refunded";
    else if (settled) phase = "unpaid";
    else phase = slow || !(first?.fresh ?? true) ? "waiting" : "confirming";
  } else if (error?.status === 404) phase = "not-found";
  else if (error && error.status !== 401) phase = "error";
  else phase = "loading";

  return {
    transaction,
    phase,
    /** This visit saw it before it settled. */
    watched: first !== null && !first.settled,
    isChecking: isValidating,
    /** Ask now. */
    checkAgain: () => void mutate(),
  };
}
