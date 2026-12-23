import { exportList } from "@/lib/exportList";
import { isApiError, request } from "./client";
import type {
  DataExport,
  ExportMessage,
  ExportPage,
  ExportUsage,
  LinkChallenge,
  ReferralSummary,
  Snapshot,
  SupportRequest,
  SupportRequestInput,
  UsagePeriod,
  UsageSeries,
  UsageTimes,
} from "./types";

export const ACCOUNT_KEY = "/api/account";

/** The one snapshot every page reads: identity, wallet, usage, purchases. */
export function getAccount(): Promise<Snapshot> {
  return request<Snapshot>(ACCOUNT_KEY);
}

/** Issues a four-letter link code. A new code invalidates the previous one. */
export function createLinkCode(): Promise<LinkChallenge> {
  return request<LinkChallenge>("/api/account/link-code", { method: "POST" });
}

/**
 * Disconnects the WhatsApp number from this SAMKIEL ID. Credits, plan and
 * chats stay with the number. 409 means it was not linked any more.
 */
export function unlinkWhatsApp(): Promise<{ linked: false }> {
  return request<{ linked: false }>("/api/account/unlink", { method: "POST" });
}

/** The usage charts' key: the period and the visitor's time zone, so "a day" is their day. */
export function usageKey(days: UsagePeriod, timeZone: string): string {
  return `${ACCOUNT_KEY}/usage?${new URLSearchParams({ days: String(days), tz: timeZone })}`;
}

/** Credits and requests per day, and per tool, over the period in the key. */
export function getUsage(key: string): Promise<UsageSeries> {
  return request<UsageSeries>(key);
}

/** The busy times' key. It has no period: they are always the last 90 days. */
export function usageTimesKey(timeZone: string): string {
  return `${ACCOUNT_KEY}/usage/times?${new URLSearchParams({ tz: timeZone })}`;
}

/** Requests by weekday and hour, in the time zone in the key. */
export function getUsageTimes(key: string): Promise<UsageTimes> {
  return request<UsageTimes>(key);
}

// ---------------------------------------------------------------------------
// Referrals
// ---------------------------------------------------------------------------

export const REFERRALS_KEY = `${ACCOUNT_KEY}/referrals`;

/** The invite link, what it pays, and who has joined (by date). 409 means no number is linked. */
export function getReferrals(): Promise<ReferralSummary> {
  return request<ReferralSummary>(REFERRALS_KEY);
}

// ---------------------------------------------------------------------------
// Help
// ---------------------------------------------------------------------------

export const SUPPORT_KEY = `${ACCOUNT_KEY}/support`;

/** The person's ten latest help requests, newest first. Works without a linked number. */
export async function getSupportRequests(): Promise<SupportRequest[]> {
  return (await request<{ requests: SupportRequest[] }>(SUPPORT_KEY)).requests;
}

/**
 * Sends a help request. 400 carries a reason to show beside the form, 429
 * means the day's limit is reached.
 */
export function sendSupportRequest(input: SupportRequestInput): Promise<SupportRequest> {
  return request<SupportRequest>(SUPPORT_KEY, { method: "POST", body: input });
}

// ---------------------------------------------------------------------------
// Privacy & data
// ---------------------------------------------------------------------------

/** The export's two long lists, which come a page at a time. */
export type ExportListName = "messages" | "usage";

/**
 * One of the export's long lists, whole and in the order it was written.
 * The rules for gathering it are in lib/exportList.ts: a page that fails
 * for no fault of the request is asked for again, and `complete` is false
 * when the list came up short. `onPage` hears how many rows have arrived
 * so far.
 */
function readExportList<Row>(list: ExportListName, onPage?: (received: number) => void): Promise<{ rows: Row[]; complete: boolean }> {
  return exportList<Row>({
    readPage: (before) => request<ExportPage<Row>>(`${ACCOUNT_KEY}/export/${list}${before ? `?${new URLSearchParams({ before })}` : ""}`),
    statusOf: (error) => (isApiError(error) ? error.status : null),
    onPage,
  });
}

/**
 * What Zox holds for the person, as one object ready to save: the account
 * first, then the chat history and the usage list, each a page at a time.
 * `onProgress` hears how many messages have arrived, of how many. 423 means
 * the number was linked less than a day ago and this is not open yet.
 * The first request is made once and never repeated here: it is the one
 * the backend tells the number about on WhatsApp. `cutShort` names any
 * list that did not arrive whole; the file is still worth saving.
 */
export async function getDataExport(
  onProgress?: (received: number, total: number) => void,
): Promise<DataExport & { messages: ExportMessage[]; usage: ExportUsage[]; cutShort?: ExportListName[] }> {
  const data = await request<DataExport>(`${ACCOUNT_KEY}/export`);
  const messages = data.messageCount > 0
    ? await readExportList<ExportMessage>("messages", (received) => onProgress?.(received, Math.max(data.messageCount, received)))
    : { rows: [], complete: true };
  const usage = data.usageCount > 0 ? await readExportList<ExportUsage>("usage") : { rows: [], complete: true };
  // Said in the file itself, so a list that was cut short never reads as whole.
  const cutShort: ExportListName[] = [...(messages.complete ? [] : ["messages" as const]), ...(usage.complete ? [] : ["usage" as const])];
  return { ...data, ...(cutShort.length ? { cutShort } : {}), messages: messages.rows, usage: usage.rows };
}

/**
 * Deletes what Zox holds for the person: chats, usage, credits (bought ones
 * too) and the SAMKIEL ID link. It cannot be undone. `expectedNumber` is
 * the WhatsApp number the page said the deletion was for, or null when it
 * showed none; if the account is no longer that one, nothing is deleted and
 * the answer is 412. 409 means a payment started in the last day has not
 * finished (or the number is no longer linked), and 423 that the number was
 * linked less than a day ago.
 */
export function deleteData(expectedNumber: string | null): Promise<{ deleted: true }> {
  return request<{ deleted: true }>(`${ACCOUNT_KEY}/delete`, { method: "POST", body: { confirm: "DELETE", number: expectedNumber } });
}
