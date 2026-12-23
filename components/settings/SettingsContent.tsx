"use client";

import { useEffect, useState, type ReactNode } from "react";
import { LinkWhatsApp } from "@/components/account/LinkWhatsApp";
import { LoadingRegion } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { useAccount } from "@/hooks/useAccount";
import { cn } from "@/lib/cn";
import { IdentityRows, IdentityRowsSkeleton } from "./IdentityRows";
import { PlanRows, PlanRowsSkeleton } from "./PlanRows";
import { PrivacyRow } from "./PrivacyRow";
import { SignOutRow } from "./SignOutRow";
import { WhatsAppRows, WhatsAppRowsSkeleton } from "./WhatsAppRows";

const blocks = "flex flex-col gap-12 lg:gap-16";

/**
 * The page's one column. The way to Privacy & data, then Sign out, close it
 * whatever sits above: neither needs account data. Because they are
 * rendered here once, a sign-out in progress carries on when the sections
 * above it change.
 */
function Column({ children }: { children?: ReactNode }) {
  return (
    <div className={cn("max-w-160", blocks)}>
      {children}
      <PrivacyRow />
      <SignOutRow />
    </div>
  );
}

/**
 * Settings, one column (DESIGN.md, "Dashboard shell"): Profile, WhatsApp,
 * Plan, then the way to Privacy & data (its own page, where a person
 * downloads or deletes what Zox holds) and Sign out. There is no
 * Notifications section: Zox sends none yet, and the page shows nothing
 * the product cannot do. In each state:
 * - loading: skeleton sections laid out like the linked page
 * - failed: one line saying so, with a retry
 * - not linked: the profile, then the WhatsApp link flow in WhatsApp's
 *   place. There is no plan without a number
 * - linked: profile, number, plan. When the link lands during this visit,
 *   one line above them confirms it
 * A closed account (403) renders none of these; the shell already says why.
 * Privacy & data and Sign out follow in every state, that one included.
 * The details shown are read-only. The one change made here is unlinking
 * the WhatsApp number, after which the link flow takes its place.
 */
export function SettingsContent() {
  const { snapshot, error, isValidating, refresh } = useAccount();

  // Remember if this visit started unlinked, to confirm the link when it lands.
  const [startedUnlinked, setStartedUnlinked] = useState(false);
  // Set when the number is unlinked here, to say so above the link flow.
  const [justUnlinked, setJustUnlinked] = useState(false);
  useEffect(() => {
    if (snapshot && !snapshot.linked) setStartedUnlinked(true);
    if (snapshot?.linked) setJustUnlinked(false);
  }, [snapshot]);

  if (!snapshot) {
    if (error?.status === 403) return <Column />;
    // 401 is already on its way to the sign-in page, so keep the skeleton.
    if (error && error.status !== 401) {
      return (
        <Column>
          <ErrorState
            message="Couldn't load your settings. Try again."
            onRetry={() => void refresh()}
            retryLabel={isValidating ? "Trying again" : "Try again"}
            className="border-y border-line"
          />
        </Column>
      );
    }
    return (
      <Column>
        <LoadingRegion label="Loading your settings" className={blocks}>
          <IdentityRowsSkeleton />
          <WhatsAppRowsSkeleton />
          <PlanRowsSkeleton />
        </LoadingRegion>
      </Column>
    );
  }

  if (!snapshot.linked) {
    return (
      <Column>
        {justUnlinked ? (
          <p role="status" className="text-sm text-ink">
            WhatsApp is unlinked. Your credits and chats stay with the number.
          </p>
        ) : null}
        <IdentityRows identity={snapshot.identity} />
        <LinkWhatsApp identityId={snapshot.identity.id} />
      </Column>
    );
  }

  return (
    <Column>
      <div className="flex flex-col gap-6">
        {startedUnlinked ? (
          <p role="status" className="text-sm text-positive">
            WhatsApp is linked.
          </p>
        ) : null}
        <IdentityRows identity={snapshot.identity} />
      </div>
      <WhatsAppRows
        account={snapshot.account}
        onUnlinked={() => {
          setJustUnlinked(true);
          void refresh();
        }}
      />
      <PlanRows tier={snapshot.account.tier} />
    </Column>
  );
}
