"use client";

import { useState } from "react";
import { LoadingRegion } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { TextLink } from "@/components/ui/TextLink";
import { useAccount } from "@/hooks/useAccount";
import { ACCOUNTS_URL } from "@/lib/paths";
import { linkedNumber } from "./ActionSection";
import { DeleteData, DeleteDataSkeleton } from "./DeleteData";
import { DownloadData, DownloadDataSkeleton } from "./DownloadData";

/** The page's one column, its blocks spaced as Settings spaces its own. */
const column = "flex max-w-160 flex-col gap-12 lg:gap-16";

/**
 * Where the rest is: how long data is kept (the Privacy Policy's section on
 * it), the SAMKIEL ID account, which Zox does not hold, and the other way
 * to delete. Then the way back to Settings, 44px tall so it is easy to tap.
 */
function Elsewhere() {
  return (
    <div className="text-sm text-ink-2">
      <p className="max-w-[60ch]">
        The <TextLink href="/privacy#how-long-we-keep-it">Privacy Policy</TextLink> says how long each kind of data is
        kept. Your SAMKIEL ID account is separate: manage or delete it on the{" "}
        <TextLink href={ACCOUNTS_URL} external>
          SAMKIEL ID account site
        </TextLink>
        . Deleting also works on WhatsApp: send Zox &ldquo;delete my data&rdquo;.
      </p>
      <TextLink href="/dashboard/settings" className="mt-2 inline-flex min-h-11 items-center">
        Back to Settings
      </TextLink>
    </div>
  );
}

/**
 * Privacy & data, a page of Settings, in each of its states:
 * - loading: skeletons laid out like the two sections
 * - failed: one line saying so, with a retry
 * - loaded: Download your data, Delete your data, then where the rest is
 *   kept and the way back to Settings
 * - closed (403): one line. The backend refuses both actions for a closed
 *   account, so neither section is offered; the line says so and points to
 *   the public Contact page, which is where such a person can ask. The
 *   shell already says the account cannot be used
 * There is no "not linked" stand-in here: the page works with or without a
 * WhatsApp number. Without one it says so in a line, and both sections
 * speak of this SAMKIEL ID, whose help requests are all Zox then holds.
 */
export function PrivacyContent() {
  const { snapshot, error, isValidating, refresh } = useAccount();
  // A download still gathering holds a delete back, so the file is whole.
  const [downloading, setDownloading] = useState(false);

  if (!snapshot) {
    if (error?.status === 403) {
      return (
        <p className="max-w-[60ch] text-base text-ink-2">
          This account can&apos;t download or delete its data from here. To ask for either, see the{" "}
          <TextLink href="/contact">Contact</TextLink> page.
        </p>
      );
    }
    // 401 is already on its way to the sign-in page, so keep the skeleton.
    if (error && error.status !== 401) {
      return (
        <ErrorState
          message="Couldn't load your account. Try again."
          onRetry={() => void refresh()}
          retryLabel={isValidating ? "Trying again" : "Try again"}
          className="max-w-160 border-y border-line"
        />
      );
    }
    return (
      <LoadingRegion label="Loading privacy and data" className={column}>
        <DownloadDataSkeleton />
        <DeleteDataSkeleton />
      </LoadingRegion>
    );
  }

  const number = linkedNumber(snapshot);

  return (
    <div className={column}>
      <div className="flex flex-col gap-6">
        {number === null ? (
          <p className="max-w-[60ch] text-base text-ink-2">
            No WhatsApp number is linked, so Zox holds nothing for this SAMKIEL ID beyond the help requests sent from
            it.
          </p>
        ) : null}
        <DownloadData number={number} onRunningChange={setDownloading} />
      </div>
      <DeleteData number={number} downloading={downloading} noticeDays={snapshot.paymentNoticeDays} />
      <Elsewhere />
    </div>
  );
}
