/**
 * What each plan changes in the chat. The backend owns these rules and
 * enforces them; Billing only names them. tests/plans.test.mjs compares
 * them with its source and fails when the two have drifted apart.
 */

import type { Tier } from "./api/types";
import { CREDIT_PACKAGES, type PackageId } from "./pricing";

export interface PlanRules {
  /** Messages Zox takes from one number in a minute (zox: RATE_LIMITS in src/queue/worker.ts). */
  messagesPerMinute: number;
  /** How many of the last messages Zox reads back (zox: CONTEXT_WINDOW_LIMITS in src/ai/contextWindow.ts). */
  looksBack: number;
  /** Whether answers come from the larger of the two models (zox: models in src/ai/groq.ts). */
  largerModel: boolean;
}

export const PLAN_RULES: Record<Tier, PlanRules> = {
  free: { messagesPerMinute: 5, looksBack: 10, largerModel: false },
  basic: { messagesPerMinute: 10, looksBack: 10, largerModel: false },
  pro: { messagesPerMinute: 15, looksBack: 15, largerModel: true },
  max: { messagesPerMinute: 15, looksBack: 15, largerModel: true },
};

const creditsIn = Object.fromEntries(CREDIT_PACKAGES.map(({ id, credits }) => [id, credits])) as Record<PackageId, number>;

/**
 * What comes with each pack besides credits. Pro and Max are named together
 * because their rules are the same: nobody should pay for Max to get more
 * than Pro.
 */
export const PLAN_WORDS =
  `Basic (${creditsIn.basic} credits): ${PLAN_RULES.basic.messagesPerMinute} messages a minute instead of ${PLAN_RULES.free.messagesPerMinute}. ` +
  `Pro (${creditsIn.pro}) and Max (${creditsIn.max}): ${PLAN_RULES.pro.messagesPerMinute} a minute, the larger model, and Zox looks back further in the chat.`;

/** What one web search costs (zox: creditCost in src/tools/webSearch.ts). */
export const WEB_SEARCH_CREDITS = 2;
