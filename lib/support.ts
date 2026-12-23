/**
 * Help requests: the words the Help page uses for each topic and status,
 * and the form's limits. The limits are the backend's (zox:
 * src/account/support.ts); the form checks them first so the person hears
 * about a problem before sending.
 */

import type { SupportTopic } from "@/lib/api/types";

/** The topics, in the order the form offers them. */
export const SUPPORT_TOPICS: readonly { value: SupportTopic; label: string; detail: string }[] = [
  { value: "refund", label: "Refund", detail: "Money back for a purchase" },
  { value: "dispute", label: "Payment problem", detail: "Charged twice, charged in error, or credits never arrived" },
  { value: "problem", label: "Something isn't working", detail: "Zox or this dashboard" },
  { value: "other", label: "Something else", detail: "A question or a suggestion" },
];

/** Topics that are about a purchase, so the form offers to say which one. */
export const PURCHASE_TOPICS: readonly SupportTopic[] = ["refund", "dispute"];

export const SUPPORT_MESSAGE_MIN = 10;
export const SUPPORT_MESSAGE_MAX = 2000;

const TOPIC_WORDS: Record<SupportTopic, string> = {
  refund: "Refund",
  dispute: "Payment problem",
  problem: "Something isn't working",
  other: "Something else",
};

/** The topic as the list of requests shows it. An unknown topic reads as "Request". */
export function topicWord(topic: string): string {
  return TOPIC_WORDS[topic as SupportTopic] ?? "Request";
}

/** The status as the list of requests shows it. Anything but "closed" is still open. */
export function requestStatusWord(status: string): string {
  return status === "closed" ? "Answered" : "Open";
}
