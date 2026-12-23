import type { ReactNode } from "react";
import { TextLink } from "@/components/ui/TextLink";
import { FREE_DAILY_CREDITS } from "@/lib/pricing";
import { LINK_SETTLE_HOURS } from "@/lib/privacy";
import { statusWord } from "@/lib/purchases";
import { topicWord } from "@/lib/support";

/** One of the Help page's common questions. */
export interface HelpFaq {
  /** Stable and unique: it builds the ids that tie a question to its answer. */
  id: string;
  question: string;
  answer: ReactNode;
  /**
   * A closing sentence that points at the request form further down the
   * page. It is left out when the form is not shown, which is a closed
   * account, so no answer sends anyone to a form that is not there.
   */
  ask?: ReactNode;
}

/**
 * The Help page's common questions, kept as data so one can be added,
 * reworded or moved here without touching the list that draws them
 * (HelpFaqs.tsx).
 *
 * Each answer says only what the product does today and links to the page
 * that settles the matter. An answer has to hold however the backend is set
 * up, so one that depends on a switch says so: Referrals has no link and no
 * "How it works" while invites are paused. Top-ups can be closed as well,
 * when no payment provider is set up, so an answer says where to top up
 * and never that it can be done right now: Billing says when it cannot.
 * Numbers come from lib/pricing.ts and lib/privacy.ts, which tests tie to
 * the backend, or are left to the page that owns them: Pricing for what
 * things cost, the Refund Policy for refund terms, Referrals for what an
 * invite pays. Status and topic names come from the helpers Billing and the
 * request form use, so the words here cannot drift from theirs.
 */
export const HELP_FAQS: readonly HelpFaq[] = [
  {
    id: "credits",
    question: "How do credits work?",
    answer: (
      <>
        Every request to Zox uses credits. You get {FREE_DAILY_CREDITS} free credits a day. They are used first, and
        they refill every 24 hours instead of adding up. Credits you buy stay until you use them.{" "}
        <TextLink href="/pricing">Pricing</TextLink> has the packs and what each kind of request costs.
      </>
    ),
  },
  {
    id: "payment",
    question: "I paid, but my credits haven't arrived",
    answer: (
      <>
        Open the purchase under <TextLink href="/dashboard/billing">Billing</TextLink> to see its status. Credits are
        added once the payment is confirmed, so don&apos;t pay again for the same package.
      </>
    ),
    ask: (
      <>
        If it stays {statusWord("pending")} or {statusWord("needs_review")}, send a{" "}
        &ldquo;{topicWord("dispute")}&rdquo; request below and choose that purchase.
      </>
    ),
  },
  {
    id: "refunds",
    question: "Can I get a refund?",
    answer: (
      <>
        The <TextLink href="/refunds">Refund Policy</TextLink> says what we refund and how to ask.
      </>
    ),
    ask: (
      <>
        To ask from here, send a &ldquo;{topicWord("refund")}&rdquo; request below and choose the purchase.
      </>
    ),
  },
  {
    id: "whatsapp",
    question: "How do I link or unlink my WhatsApp number?",
    answer: (
      <>
        To link, open <TextLink href="/dashboard">Home</TextLink>, get a code and send it to Zox from the number you
        want to link. To unlink, use <TextLink href="/dashboard/settings">Settings</TextLink>, or send UNLINK to Zox
        on WhatsApp and confirm. Your credits, plan and chats stay with the number and come back when you link it
        again.
      </>
    ),
  },
  {
    id: "invite",
    question: "How do I invite a friend?",
    answer: (
      <>
        Open <TextLink href="/dashboard/referrals">Referrals</TextLink>. While invites are on, you get your invite
        link there, and the page says how invites work. It also lists the friends who have joined.
      </>
    ),
  },
  {
    id: "data",
    question: "How do I download or delete my data?",
    answer: (
      <>
        Both are in Settings, under <TextLink href="/dashboard/settings/privacy">Privacy &amp; data</TextLink>. You
        can also send Zox &ldquo;delete my data&rdquo; on WhatsApp and confirm. Deleting removes your chats, usage
        history and credits, bought ones too, and it can&apos;t be undone. For the first {LINK_SETTLE_HOURS} hours
        after you link a number, the dashboard can&apos;t do either; deleting on WhatsApp still works.
      </>
    ),
  },
  {
    id: "no-reply",
    question: "Zox isn't replying",
    answer: (
      <>
        Check your credits on <TextLink href="/dashboard">Home</TextLink>. Without credits Zox can&apos;t answer. Free
        credits refill every 24 hours, and <TextLink href="/dashboard/billing">Billing</TextLink> is where you top up.
      </>
    ),
    ask: (
      <>
        If you have credits and still get no answer, send a &ldquo;{topicWord("problem")}&rdquo; request below.
      </>
    ),
  },
];
