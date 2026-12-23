"use client";

import { useEffect, useState } from "react";
import { useSWRConfig } from "swr";
import { NotLinked } from "@/components/account/NotLinked";
import { pageBlocks } from "@/components/shell/layout";
import { LoadingRegion } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { TextLink } from "@/components/ui/TextLink";
import { useAccount } from "@/hooks/useAccount";
import { useReferrals } from "@/hooks/useReferrals";
import { ACCOUNT_KEY } from "@/lib/api/account";
import { NETWORK_ERROR } from "@/lib/api/client";
import type { ReferralSummary } from "@/lib/api/types";
import { creditCount } from "@/lib/format";
import { HowItWorks, HowItWorksSkeleton, bonusCredits } from "./HowItWorks";
import { InviteLink, InviteLinkSkeleton } from "./InviteLink";
import { InviteList, InviteListSkeleton } from "./InviteList";

/** A load that failed, in plain words. A request that never got an answer is a connection problem. */
function loadFailure(status: number): string {
  return status === NETWORK_ERROR
    ? "Couldn't reach Zox. Check your connection and try again."
    : "Couldn't load your invites. Try again.";
}

/** The page while it loads: its three blocks as skeletons, in the final layout. */
function Loading() {
  return (
    <LoadingRegion label="Loading your invites" className={pageBlocks}>
      <InviteLinkSkeleton />
      <HowItWorksSkeleton />
      <InviteListSkeleton />
    </LoadingRegion>
  );
}

/**
 * One quiet line for someone who joined on a friend's invite: the bonus
 * their next top-up will bring, with the way to Billing, or the bonus
 * that has already landed. "Next", not "first": someone who topped up
 * while invites were paused got none, and it is their next one that
 * counts. It says nothing to anyone else, for a bonus of
 * 0, or about a bonus still to come while invites are paused: a top-up
 * made then brings none, so the line would promise what does not happen.
 */
function InvitedNote({ summary }: { summary: ReferralSummary }) {
  const { invited, enabled, friendBonus } = summary;
  if (!invited) return null;

  const line = "max-w-[60ch] text-sm text-ink-2";
  if (invited.bonus === null) {
    if (!enabled || friendBonus <= 0) return null;
    return (
      <p className={line}>
        You joined on a friend&apos;s invite. Your next top-up comes with {bonusCredits(friendBonus)}.{" "}
        <TextLink href="/dashboard/billing">Top up</TextLink>
      </p>
    );
  }
  if (invited.bonus <= 0) return null;
  return <p className={line}>Your invite bonus of {creditCount(invited.bonus)} has been added to your wallet.</p>;
}

/**
 * Referrals, in each of its states:
 * - loading: skeletons in the final layout, while the account or the
 *   invites are on their way. A 409 or 403 kept from an earlier visit is
 *   not an answer: the page waits for the one to its own request
 * - failed: one line and a retry, whichever of the two requests failed
 * - not linked: invites belong to a WhatsApp number, so the way forward
 *   is linking one. The invites request answering 409 means the same
 * - linked: a line for someone who joined on an invite themselves, the
 *   invite link (the page's focal point), how an invite pays, then who
 *   has joined. While invites are paused no invite is recorded and none
 *   pays out, so "How it works" is left out: its steps would not hold
 * A closed account (403, from either request) renders nothing here; the
 * shell already says why.
 */
export function ReferralsContent() {
  const { mutate } = useSWRConfig();
  const { snapshot, error, isValidating, refresh } = useAccount();
  // Invites belong to the linked number, and the answer is kept per account
  // (useReferrals), so a number linked later starts from its own.
  const accountId = snapshot?.linked ? snapshot.account.id : null;
  const invites = useReferrals(accountId);
  const invitesStatus = invites.error?.status;

  // SWR keeps a failed answer for each account and hands it back the next
  // time the page asks, until its new request has answered. A 409 or 403
  // kept like that is old news: the same number may have been linked again
  // since, or the account reopened. So it is not acted on while a new
  // request is on its way, nor in the moment before SWR has started one,
  // when the answer on hand is still the one that was already there when
  // the page began asking for this account. The skeletons show instead.
  const [held, setHeld] = useState({ accountId, error: invites.error });
  if (held.accountId !== accountId) setHeld({ accountId, error: invites.error });
  const invitesStale =
    (invitesStatus === 409 || invitesStatus === 403) && (invites.isValidating || invites.error === held.error);
  // What the invites request has said on this visit: not linked (409), closed (403), or neither.
  const invitesSays = invitesStale ? undefined : invitesStatus;

  // The invites request can be the first to learn that the number was
  // unlinked (409) or the account closed (403). Read the account again, so
  // the rest of the dashboard says the same.
  useEffect(() => {
    if (invitesSays === 409 || invitesSays === 403) void mutate(ACCOUNT_KEY);
  }, [invitesSays, mutate]);

  if (!snapshot) {
    if (error?.status === 403) return null;
    // 401 is already on its way to the sign-in page, so keep the skeleton.
    if (error && error.status !== 401) {
      return (
        <ErrorState
          message={loadFailure(error.status)}
          onRetry={() => void refresh()}
          retryLabel={isValidating ? "Trying again" : "Try again"}
          className="border-y border-line"
        />
      );
    }
    return <Loading />;
  }

  if (!snapshot.linked || invitesSays === 409) {
    return <NotLinked body="Invites belong to a WhatsApp number. Link yours, then come back for your invite link." />;
  }
  if (invitesSays === 403) return null;
  if (invitesStale) return <Loading />;

  const { summary } = invites;
  if (!summary) {
    // 401 again keeps the skeleton: sign-in is already on its way.
    if (invites.error && invitesStatus !== 401) {
      return (
        <ErrorState
          message={loadFailure(invites.error.status)}
          onRetry={() => void invites.refresh()}
          retryLabel={invites.isValidating ? "Trying again" : "Try again"}
          className="border-y border-line"
        />
      );
    }
    return <Loading />;
  }

  return (
    <div className={pageBlocks}>
      {/* The line for an invited person sits close above the link, not a whole block away. */}
      <div className="flex flex-col gap-6">
        <InvitedNote summary={summary} />
        <InviteLink summary={summary} />
      </div>
      {summary.enabled ? <HowItWorks terms={summary} /> : null}
      <InviteList summary={summary} />
    </div>
  );
}
