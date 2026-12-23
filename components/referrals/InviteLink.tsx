"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import type { ReferralSummary } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";
import { ACCOUNTS_URL } from "@/lib/paths";
import { bonusCredits } from "./HowItWorks";

/** The block's frame: the one raised surface on the page, so the link is where the eye lands. */
const panel = "rounded-lg border border-line bg-surface p-6 md:p-8";

/** The link's own box: paper inside the surface, as an input would be. The placeholder reuses it. */
const linkBox = "mt-4 max-w-160 rounded-md border border-line bg-paper px-4 py-3";

/** The sentence under the heading when there is no link to show. */
const lead = "mt-4 max-w-[52ch] text-base text-ink-2";

/** The backend builds the link. It is only shared or opened when it reads as an https address. */
function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

/** What goes out with the link: one sentence, naming the friend's bonus only when there is one. */
function shareText(friendBonus: number): string {
  return friendBonus > 0
    ? `Use my link to try Zox, an AI agent on WhatsApp, and your first top-up comes with ${bonusCredits(friendBonus)}.`
    : "Use my link to try Zox, an AI agent on WhatsApp.";
}

/** Who gets what when a friend first tops up, leaving out a side that gets nothing. Null when neither does. */
function rewardLine(friendBonus: number, rewardCredits: number): string | null {
  if (friendBonus > 0 && rewardCredits > 0) {
    return `Your friend gets ${bonusCredits(friendBonus)} with their first top-up, and you get ${formatCount(rewardCredits)}.`;
  }
  if (friendBonus > 0) return `Your friend gets ${bonusCredits(friendBonus)} with their first top-up.`;
  if (rewardCredits > 0) return `You get ${bonusCredits(rewardCredits)} when a friend tops up for the first time.`;
  return null;
}

/**
 * The last line under the actions. The link is the username, so it does
 * not survive a change of username. The words are kept here because the
 * loading placeholder holds room for this same sentence.
 */
const usernameNote = "Your link is made from your SAMKIEL ID username. If you change the username, share the new link.";

/**
 * What a pause means, said where the link would be. While invites are
 * paused the backend records nobody new and pays for no top-up, not even a
 * friend's first. That friend's invite is not used up: the first top-up
 * they make after the pause is the one that counts. So nothing is promised
 * for a top-up made during the pause, and the second sentence is left out
 * when an invite pays neither side.
 */
function pausedLine(friendBonus: number, rewardCredits: number): string {
  const paused = "Invites are paused for now, so new friends can't join and top-ups bring no bonus.";
  return friendBonus > 0 || rewardCredits > 0
    ? `${paused} For a friend with no bonus yet, their first top-up after the pause is the one that counts.`
    : paused;
}

/** Closing the share sheet, or pressing Share while it is still open, is not a failure. */
function shareWasDismissed(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("name" in error)) return false;
  return error.name === "AbortError" || error.name === "InvalidStateError";
}

/** What came of the last press. */
type Notice = "idle" | "copied" | "copy-failed" | "share-failed";

interface LinkActionsProps {
  link: string;
  friendBonus: number;
  rewardCredits: number;
}

/**
 * The link, exactly as the backend wrote it, and the ways to send it:
 * Copy (the page's primary action), Share where the browser has a share
 * sheet, and a quiet button that opens WhatsApp with the message filled
 * in. A press is answered on the line under the link: "Copied." for two
 * seconds, or what to do when the copy or the share sheet failed. Under
 * the actions, one line says who gets what, and one that the link follows
 * the username (usernameNote).
 */
function LinkActions({ link, friendBonus, rewardCredits }: LinkActionsProps) {
  const [notice, setNotice] = useState<Notice>("idle");
  useEffect(() => {
    if (notice !== "copied") return;
    const timer = window.setTimeout(() => setNotice("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Only the browser knows whether it has a share sheet, so the first
  // render leaves the button out, as the server's would. A layout effect
  // adds it before the block is painted, so nothing moves.
  const [canShare, setCanShare] = useState(false);
  useLayoutEffect(() => {
    setCanShare(typeof navigator.share === "function");
  }, []);

  // Copying puts the link on the clipboard as it is shown. Handing it to
  // another app as an address is a different matter: only an https one.
  const sendable = isHttpsUrl(link);
  const text = shareText(friendBonus);
  const whatsAppHref = sendable ? `https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}` : null;
  const reward = rewardLine(friendBonus, rewardCredits);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setNotice("copied");
    } catch {
      setNotice("copy-failed");
    }
  }

  async function share() {
    setNotice("idle");
    try {
      await navigator.share({ text, url: link });
    } catch (error) {
      if (!shareWasDismissed(error)) setNotice("share-failed");
    }
  }

  return (
    <>
      {/* select-all: one tap selects the whole link, for copying by hand. */}
      <p data-testid="invite-link" className={cn(linkBox, "select-all text-base font-medium break-all text-ink sm:text-lg")}>
        {link}
      </p>

      {/* The answer to a press sits under the link, as a field's message would.
          One line is always held for it, so "Copied." moves nothing. */}
      <div className="mt-2 min-h-lh text-sm">
        {/* Kept in the page while empty, so a screen reader announces the word when it arrives. */}
        <p role="status" className="text-positive">
          {notice === "copied" ? "Copied." : null}
        </p>
        {notice === "copy-failed" ? (
          <p role="alert" className="max-w-[52ch] text-danger">
            Couldn&apos;t copy it. Select the link above and copy it by hand.
          </p>
        ) : null}
        {notice === "share-failed" ? (
          <p role="alert" className="max-w-[52ch] text-danger">
            Couldn&apos;t open sharing. Copy the link instead.
          </p>
        ) : null}
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Button variant="primary" onClick={() => void copyLink()} className="w-full sm:w-auto">
          Copy link
        </Button>
        {sendable && canShare ? (
          <Button variant="secondary" onClick={() => void share()} className="w-full sm:w-auto">
            Share
          </Button>
        ) : null}
        {/* A quiet button, not a text link: the link colour is too faint on this panel's surface (4.3:1). ink-2 passes AA. */}
        {whatsAppHref ? (
          <ButtonLink href={whatsAppHref} variant="quiet" external className="w-full sm:w-auto">
            Send on WhatsApp
          </ButtonLink>
        ) : null}
      </div>

      {reward ? <p className="mt-4 max-w-160 text-sm text-ink-2">{reward}</p> : null}
      <p className={`${reward ? "mt-2" : "mt-4"} max-w-160 text-sm text-ink-2`}>{usernameNote}</p>
    </>
  );
}

type View = "link" | "needs-username" | "paused";

/**
 * The invite link, the page's focal point, in each of its states:
 * - a link: the link and the ways to send it (LinkActions)
 * - no username yet: the link is made from the SAMKIEL ID username, so
 *   the one action is choosing one on the accounts site, then coming back
 * - invites paused: no link, and what the pause means (pausedLine)
 * When the block moves from one state to another, the control that had
 * focus is gone, so focus goes to the heading. As in LinkWhatsApp, that
 * happens only if the person has used this block during this visit and
 * focus has not moved elsewhere on the page.
 */
export function InviteLink({ summary }: { summary: Pick<ReferralSummary, "enabled" | "link" | "friendBonus" | "rewardCredits"> }) {
  const { enabled, link, friendBonus, rewardCredits } = summary;
  const view: View = !enabled ? "paused" : link ? "link" : "needs-username";

  const section = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const used = useRef(false);
  const lastView = useRef(view);
  useEffect(() => {
    if (lastView.current === view) return;
    lastView.current = view;
    const active = document.activeElement;
    const focusIsFree = !active || active === document.body || section.current?.contains(active);
    if (used.current && focusIsFree) heading.current?.focus();
  }, [view]);

  return (
    <section ref={section} aria-labelledby="invite-link-heading" className={panel} onFocus={() => (used.current = true)}>
      <h2 id="invite-link-heading" ref={heading} tabIndex={-1} className="text-lg font-semibold text-ink">
        Your invite link
      </h2>

      {view === "link" && link ? (
        <LinkActions link={link} friendBonus={friendBonus} rewardCredits={rewardCredits} />
      ) : view === "paused" ? (
        <p className={lead}>{pausedLine(friendBonus, rewardCredits)}</p>
      ) : (
        <>
          <p className={lead}>You need a SAMKIEL ID username first. Your invite link is made from it.</p>
          <ButtonLink href={`${ACCOUNTS_URL}/personal-info`} variant="primary" external className="mt-8 w-full sm:w-auto">
            Choose a username
          </ButtonLink>
          <p className="mt-4 max-w-[52ch] text-sm text-ink-2">Come back to this page afterwards and your link will be here.</p>
        </>
      )}
    </section>
  );
}

/**
 * Loading placeholder, laid out like the block with a link in it: the
 * heading, the link in its box, the line held for the answer to a press,
 * the actions (stacked on phones, in a row from sm), the line on who gets
 * what, which runs to two lines on phones, and the line about the
 * username, at the height it will have.
 */
export function InviteLinkSkeleton() {
  return (
    <div aria-hidden="true" className={panel}>
      <Skeleton className="h-lh w-40 text-lg" />
      <div className={linkBox}>
        <Skeleton className="h-lh w-56 max-w-full text-base sm:text-lg" />
      </div>
      <div className="mt-2 h-lh text-sm" />
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Skeleton className="h-11 w-full rounded-md sm:w-28" />
        <Skeleton className="h-11 w-full rounded-md sm:w-20" />
        {/* Send on WhatsApp is a quiet button with no fill, so only its words get a bar, centred in the button's box. */}
        <div className="flex h-11 items-center justify-center px-5">
          <Skeleton className="h-lh w-32 text-sm" />
        </div>
      </div>
      <Skeleton className="mt-4 h-[2lh] w-full max-w-160 text-sm sm:h-lh sm:w-96" />
      {/* The line about the username takes one line on a wide screen and three or more on a phone,
          and where it breaks follows the panel's width, not a breakpoint (three lines at 375px,
          two at 768px, one at 1280px). It is the same sentence whatever loads, so it sits here
          with its ink hidden and the bar laid over it: the bar is exactly as tall as the line
          will be. */}
      <div className="relative mt-2 max-w-160 text-sm">
        <span className="invisible">{usernameNote}</span>
        <Skeleton className="absolute inset-0" />
      </div>
    </div>
  );
}
