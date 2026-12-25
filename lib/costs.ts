import { FREE_DAILY_CREDITS } from "./pricing";

/**
 * What a chat costs on average, in credits. A chat has no fixed price (it is
 * charged by length, TOKENS_PER_CREDIT in the backend), so this is measured:
 * on December 23, 2026 live chats averaged 2.3 over 30 days and 2.5 over the
 * last week. Measure again when Zox's instructions or its models change.
 */
const CHAT_CREDITS = 2.5;

/** About how many chats a day the free credits cover. */
export const FREE_CHATS_A_DAY = Math.floor(FREE_DAILY_CREDITS / CHAT_CREDITS);

/**
 * What each kind of request costs. These mirror fixed prices in the
 * backend (each tool's `creditCost` in src/tools, DOWNLOAD_CREDIT_COST in
 * src/social/types.ts, VOICE_NOTE_CREDIT_COST in src/tools/voiceNote.ts,
 * LOOKUP_CREDIT_COST in src/tools/lookups/http.ts, and TOKENS_PER_CREDIT in
 * src/billing/constants.ts).
 * The API does not expose them, so change both places together.
 */
export const CREDIT_COSTS: { label: string; cost: string }[] = [
  { label: "Chat", cost: "Usually 2 or 3 credits" },
  { label: "Quick lookup", cost: "1 credit" },
  { label: "Web search", cost: "2 credits" },
  { label: "Image reading", cost: "2 credits" },
  { label: "PDF reading", cost: "3 credits" },
  { label: "YouTube summary", cost: "3 credits" },
  { label: "Media download", cost: "3 credits each" },
  { label: "Image generation", cost: "3 credits" },
  { label: "Voice note", cost: "1 credit to listen, plus the reply" },
];
