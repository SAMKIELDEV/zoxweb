"use client";

import { Check } from "@phosphor-icons/react/dist/ssr";
import { useState } from "react";
import { LinkWhatsApp } from "@/components/account/LinkWhatsApp";
import { WhatsAppIcon } from "@/components/marketing/BrandIcons";
import { PageHeader } from "@/components/shell/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { useAccount } from "@/hooks/useAccount";
import { useNow } from "@/hooks/useNow";
import { useSettle } from "@/hooks/useSettle";
import { clockFor } from "@/lib/activity";
import type { LinkedSnapshot } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatPhone } from "@/lib/format";
import { WHATSAPP_URL } from "@/lib/site";
import { sumUsage } from "@/lib/usage";
import { LOW_BALANCE_CREDITS } from "@/lib/wallet";
import { FirstRequest } from "./FirstRequest";
import { Fortnight, FortnightSkeleton } from "./Fortnight";
import { LinkedLine } from "./LinkedLine";
import { RecentActivity, RecentActivitySkeleton } from "./RecentActivity";
import { WalletBand, WalletBandSkeleton } from "./WalletBand";

/** How often Home reads the account again while the tab is visible. */
const LIVE_BALANCE_MS = 5000;

/** Until this many requests, Home is the page for someone new. */
const SETTLED_IN = 2;

const blocks = "flex flex-col gap-11 md:gap-14";
/** The chart and the list: side by side from 1280px, one under the other below that. */
const pair = "grid gap-11 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:gap-14";

/**
 * Home, in each of its states:
 * - loading: the title, and skeletons laid out like the real page
 * - failed: one line saying so, with a retry
 * - not linked: the WhatsApp link flow
 * - linked, new to Zox: the wallet, and a first message to send (only the
 *   wallet while there are no credits to send it with)
 * - linked: the wallet, the last 14 days, and the newest requests
 * A closed account (403) shows only the title; the shell already says why.
 */
export function HomeContent() {
  // Chats on WhatsApp spend credits while this page sits open, often with
  // the phone in hand and this tab never losing focus. So poll while the
  // tab is visible, and the page follows as credits are spent.
  const { snapshot, error, isValidating, refresh } = useAccount({ refreshInterval: LIVE_BALANCE_MS });
  const settle = useSettle(snapshot !== undefined);

  // Remember that this visit began unlinked, to show the link when it lands.
  const [beganUnlinked, setBeganUnlinked] = useState(false);
  if (snapshot && !snapshot.linked && !beganUnlinked) setBeganUnlinked(true);

  if (!snapshot) {
    // 401 is already on its way to the sign-in page, so keep the skeleton.
    const failed = error !== undefined && error.status !== 401;
    if (failed) {
      return (
        <>
          <PageHeader title="Home" />
          {error.status === 403 ? null : (
            <ErrorState message="Couldn't load your account. Try again." onRetry={() => void refresh()} retrying={isValidating} className="border-y border-line" />
          )}
        </>
      );
    }
    return (
      <>
        <PageHeader
          title="Home"
          subtitle={<Skeleton className="h-lh w-60 max-w-full" />}
          action={<Skeleton className="h-11 rounded-md sm:w-44" />}
        />
        <LoadingRegion label="Loading your account" className={blocks}>
          <WalletBandSkeleton />
          <div className={pair}>
            <FortnightSkeleton />
            <RecentActivitySkeleton />
          </div>
        </LoadingRegion>
      </>
    );
  }

  if (!snapshot.linked) {
    return (
      <>
        <PageHeader title="Home" subtitle="Link your WhatsApp and your credits show up here." />
        <div className={cn("rounded-lg border border-line bg-surface p-6 md:p-8", settle)}>
          <LinkWhatsApp identityId={snapshot.identity.id} />
        </div>
      </>
    );
  }

  return <LinkedHome snapshot={snapshot} justLinked={beganUnlinked} settle={settle} />;
}

function LinkedHome({ snapshot, justLinked, settle }: { snapshot: LinkedSnapshot; justLinked: boolean; settle: string | undefined }) {
  const { account, wallet, recent, usage, identity } = snapshot;
  const now = clockFor(recent, useNow());
  const low = wallet.credits <= LOW_BALANCE_CREDITS;
  // With no credits Zox would refuse the message. Then the wallet stands alone, and Top up is the main button, until the free ones are back.
  const newcomer = wallet.credits > 0 && sumUsage(usage).requests < SETTLED_IN;

  return (
    <>
      <PageHeader
        title="Home"
        subtitle={
          justLinked ? undefined : (
            <span className={cn("flex items-center gap-1.5", settle)}>
              <Check aria-hidden="true" size={18} weight="bold" className="shrink-0 text-positive" />
              <span>
                Connected to <span className="whitespace-nowrap tabular-nums">{formatPhone(account.whatsapp_number)}</span>
              </span>
            </span>
          )
        }
        // Someone new has this button beside the message to send. One main button a page: when credits run low, that is Top up.
        action={
          WHATSAPP_URL && !newcomer ? (
            <ButtonLink href={WHATSAPP_URL} external variant={low ? "secondary" : "primary"} className={settle}>
              <WhatsAppIcon size={18} />
              Open WhatsApp
            </ButtonLink>
          ) : undefined
        }
      />
      <div className={cn(blocks, settle)}>
        {justLinked ? <LinkedLine number={account.whatsapp_number} samkielId={identity.samkielId} /> : null}
        <WalletBand wallet={wallet} recent={recent} now={now} low={low && !newcomer} />
        {newcomer ? (
          <FirstRequest first={recent[0]} />
        ) : recent.length > 0 ? (
          <div className={pair}>
            <Fortnight newest={recent[0]?.created_at} />
            <RecentActivity items={recent} now={now} />
          </div>
        ) : null}
      </div>
    </>
  );
}
