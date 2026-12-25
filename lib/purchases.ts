import type { Currency, Transaction, TransactionStatus } from "./api/types";
import { formatMoney } from "./format";

/**
 * A purchase's status in a word or two. `succeeded` is an older name for
 * `completed`. Refunds and disputes arrive as `needs_review`.
 */
const STATUS_WORDS: Record<TransactionStatus, string> = {
  pending: "Pending",
  completed: "Paid",
  succeeded: "Paid",
  failed: "Failed",
  expired: "Expired",
  needs_review: "Being checked",
  refunded: "Refunded",
};

export function statusWord(status: TransactionStatus): string {
  return STATUS_WORDS[status] ?? "Pending";
}

/** Paid, and the credits are in the wallet: the backend changes both in one step. */
export const isPaid = (status: TransactionStatus | undefined): boolean => status === "completed" || status === "succeeded";

/** Not waiting for anything any more. A payment confirmed very late can still turn an expired purchase into a paid one. */
export const isSettled = (status: TransactionStatus | undefined): boolean => status !== undefined && status !== "pending" && status in STATUS_WORDS;

const PROVIDER_NAMES: Record<Transaction["provider"], string> = { paystack: "Paystack", bachs: "Bachs" };

/** Who takes the payment, by name. */
export function providerName(provider: Transaction["provider"]): string {
  return PROVIDER_NAMES[provider] ?? "the payment provider";
}

/** Naira is paid through Paystack and US dollars through Bachs (zox: src/payments/providers.ts). */
export const providerForCurrency = (currency: Currency): string => PROVIDER_NAMES[currency === "NGN" ? "paystack" : "bachs"];

/**
 * The newest purchase still waiting for its payment, for the note on
 * Billing. Not one started on this visit: the form itself speaks of that
 * one, and saying it twice would push the page down under the person.
 */
export function waitingPurchase(transactions: Transaction[], startedHere: readonly string[] = []): Transaction | undefined {
  return transactions.find((item) => item.status === "pending" && !startedHere.includes(item.id));
}

/**
 * What was paid, or what was asked for if payment has not landed:
 * "NGN 8,250" or "USD 5.00".
 */
export function purchaseAmount(transaction: Transaction): string {
  if (transaction.paid_amount) {
    return formatMoney(transaction.paid_amount, transaction.paid_currency ?? transaction.currency);
  }
  if (transaction.expected_amount) return formatMoney(transaction.expected_amount, transaction.currency);
  return formatMoney(transaction.amount_usd, "USD");
}

/**
 * The color a status is marked with on Billing and its Purchase page, the
 * only two that use status marks (DESIGN.md, "Dashboard shell"). Always
 * shown beside the status word, never alone.
 */
export type StatusTone = "positive" | "warning" | "danger" | "neutral";

const STATUS_TONES: Record<TransactionStatus, StatusTone> = {
  pending: "warning",
  completed: "positive",
  succeeded: "positive",
  failed: "danger",
  expired: "danger",
  needs_review: "warning",
  refunded: "neutral",
};

export function statusTone(status: TransactionStatus): StatusTone {
  return STATUS_TONES[status] ?? "warning";
}
