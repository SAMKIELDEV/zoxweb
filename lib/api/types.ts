/**
 * Shapes returned by the backend through the dashboard proxy
 * (lib/server.ts). These mirror the backend contract and must not drift
 * from it. Postgres bigint and numeric columns arrive as strings.
 */

import type { PackageId } from "@/lib/pricing";

export type Tier = "free" | "basic" | "pro" | "max";

export interface Identity {
  id: string;
  samkielId: string;
  name?: string;
  email: string;
  /** The SAMKIEL ID username, which is also the person's invite code. Null until they choose one. */
  username?: string | null;
}

export interface Account {
  id: string;
  whatsapp_number: string;
  tier: Tier;
  status: "active";
  created_at: string;
}

export interface Wallet {
  /** Total spendable credits, free and permanent together. */
  credits: number;
  /** The part of `credits` that resets every 24 hours. */
  free_credits: number;
  tokens_used_this_cycle: number;
  last_free_grant_at: string;
}

export type ActionType =
  | "chat"
  | "webSearch"
  | "youtubeSummary"
  | "pdfReader"
  | "imageUnderstanding"
  | "socialMediaDownload"
  | "paperSearch"
  | "citationLookup"
  | "bookSearch"
  | "wikipedia"
  | "dictionary"
  | "wordFinder"
  | "calculator"
  | "exchangeRates"
  | "countryStats"
  | "publicHolidays"
  | "xSearch";

/** All-time totals for one action type. */
export interface UsageTotal {
  action_type: ActionType | (string & {});
  requests: number;
  tokens: string;
  credits: string;
}

/** One day of the usage charts, in the visitor's own time zone. */
export interface UsageDay {
  /** YYYY-MM-DD. */
  date: string;
  credits: number;
  requests: number;
}

/** Totals for one action type over a chart's period. */
export interface UsageToolTotal {
  action_type: ActionType | (string & {});
  requests: number;
  credits: number;
}

/** The usage charts' data: every day of the period, oldest first, and the per-tool totals over it. */
export interface UsageSeries {
  days: UsagePeriod;
  tz: string;
  daily: UsageDay[];
  byTool: UsageToolTotal[];
  /** Each day's total for each tool used on it. Missing from a backend older than this field. */
  dailyByTool?: (UsageDay & Pick<UsageToolTotal, "action_type">)[];
  /**
   * The same number of days just before the period, the last one stopped at
   * the time of day it is now. `comparable` is false when the account was
   * not there for all of them. Missing from a backend older than this field.
   */
  previous?: { daily: Pick<UsageDay, "date" | "credits">[]; comparable: boolean };
}

/** GET /api/account/usage/times: when requests were made, over the last `days` days whatever the period is. */
export interface UsageTimes {
  days: number;
  tz: string;
  /** Days with at least one request. */
  activeDays: number;
  /** Requests by weekday (1 is Monday, 7 is Sunday) and hour (0 to 23), in the visitor's time zone. Empty hours are left out. */
  cells: { weekday: number; hour: number; requests: number }[];
}

/** The periods the backend offers. Usage defaults to 14 days and also offers 7, 30 and 90. */
export type UsagePeriod = 7 | 14 | 30 | 90;

export interface Activity {
  action_type: ActionType | (string & {});
  tokens_used: number;
  credits_charged: number;
  created_at: string;
}

export type TransactionStatus =
  | "pending"
  | "completed"
  | "succeeded"
  | "failed"
  | "expired"
  | "needs_review"
  | "refunded";

export type Currency = "NGN" | "USD";

export interface Transaction {
  id: string;
  status: TransactionStatus;
  credits_added: number;
  amount_usd: string;
  paid_amount: string | null;
  paid_currency: string | null;
  currency: string | null;
  expected_amount: string | null;
  provider: "paystack" | "bachs";
  created_at: string;
}

/**
 * How many days a payment provider's own notice of a payment is kept whole
 * before the backend cuts it down to the payment details. Null when it is
 * never cut down (the backend's retention job is off). Missing from a
 * backend older than this field.
 */
type PaymentNoticeDays = number | null;

export interface UnlinkedSnapshot {
  identity: Identity;
  linked: false;
  account: null;
  paymentNoticeDays?: PaymentNoticeDays;
}

export interface LinkedSnapshot {
  identity: Identity;
  linked: true;
  account: Account;
  wallet: Wallet;
  usage: UsageTotal[];
  /** Newest 20 events. The backend does not page further. */
  recent: Activity[];
  /** Newest 20 purchases. The backend does not page further. */
  transactions: Transaction[];
  paymentNoticeDays?: PaymentNoticeDays;
}

export type Snapshot = UnlinkedSnapshot | LinkedSnapshot;

export interface LinkChallenge {
  /** Four capital letters (no I or O). Valid for 10 minutes, works once. */
  code: string;
  expiresAt: string;
  whatsappUrl: string;
}

/** Package ids come from the shared pricing constants, so Billing and the landing page agree. */
export type { PackageId } from "@/lib/pricing";

export interface CreditPackage {
  id: PackageId;
  name: string;
  credits: number;
  amountUsd: string;
  /** Null when the live naira rate could not be fetched. */
  amountNgn: string | null;
  ngnError: string | null;
}

export interface Catalog {
  packages: CreditPackage[];
  available: Record<Currency, boolean>;
}

export interface CheckoutRequest {
  packageId: PackageId;
  currency: Currency;
  /** A fresh UUID per package and currency choice. Makes retries safe. */
  checkoutKey: string;
}

export interface CheckoutResult {
  transactionId: string;
  /** Null on a replay whose provider checkout is not ready yet. */
  checkoutUrl: string | null;
  status?: TransactionStatus;
}

export interface TransactionLookup {
  transaction: Transaction;
}

// ---------------------------------------------------------------------------
// Referrals, Help and Privacy & data
// ---------------------------------------------------------------------------

/** One friend who joined on the person's invite. Dates only: the backend never says who. */
export interface ReferralFriend {
  /** ISO 8601, UTC. */
  joinedAt: string;
  /** When their first top-up paid out, or null while it is still to come. */
  rewardedAt: string | null;
  /** Credits the person earned from this friend; 0 or null when nothing was paid. */
  rewardCredits: number | null;
}

/** GET /api/account/referrals. */
export interface ReferralSummary {
  /** False while invites are switched off: there is no link then. */
  enabled: boolean;
  /** The SAMKIEL ID username the link carries, or null when the person has none yet. */
  username: string | null;
  /** The invite link, ready to share, or null (no username, or invites are off). */
  link: string | null;
  /** Credits a friend gets with their first top-up. */
  friendBonus: number;
  /** Credits the person gets at the same moment. */
  rewardCredits: number;
  /** Days after a friend's first message to Zox in which they can still add the code. */
  claimWindowDays: number;
  /** The most friends the person is paid for in any 30 days. 0 means no limit. */
  rewardLimit: number;
  /** How many friends the person was paid for in the last 30 days. */
  rewardedLast30Days: number;
  joined: number;
  rewarded: number;
  creditsEarned: number;
  /** Newest 20, newest first. */
  recent: ReferralFriend[];
  /** Set when the person joined on someone's invite: their bonus, or null while their first top-up is still to come. */
  invited: { bonus: number | null } | null;
}

export type SupportTopic = "refund" | "dispute" | "problem" | "other";

/** One help request, as the Help page lists it. What the person wrote is not sent back. */
export interface SupportRequest {
  id: string;
  topic: SupportTopic;
  status: "open" | "closed" | (string & {});
  /** The purchase it is about, if any. */
  transactionId: string | null;
  /** ISO 8601, UTC. */
  createdAt: string;
}

/** POST /api/account/support. The message is 10 to 2,000 characters. */
export interface SupportRequestInput {
  topic: SupportTopic;
  message: string;
  transactionId?: string;
}

/**
 * GET /api/account/export: what Zox holds, without the chat history. Its
 * sections are the backend's to define; the dashboard only saves them.
 */
export interface DataExport {
  exportedAt: string;
  linked: boolean;
  /** How many rows the two long lists have; the lists themselves arrive in pages. */
  messageCount: number;
  usageCount: number;
  [section: string]: unknown;
}

export interface ExportMessage {
  role: string;
  content: string;
  created_at: string;
}

export interface ExportUsage {
  action_type: string;
  tokens_used: number;
  credits_charged: number;
  created_at: string;
}

/**
 * GET /api/account/export/messages and /export/usage: one page of a list,
 * newest first. `next` asks for the page after it; null means that was the last.
 */
export interface ExportPage<Row> {
  rows: Row[];
  next: string | null;
}
