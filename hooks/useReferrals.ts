"use client";

import useSWR from "swr";
import { REFERRALS_KEY, getReferrals } from "@/lib/api/account";
import { isApiError, type ApiError } from "@/lib/api/client";
import type { ReferralSummary } from "@/lib/api/types";

/**
 * The invite link, what it pays and who has joined, for the linked account
 * `accountId`. Pass null while no number is linked: only a linked account
 * has invites. The answer is kept per account, so a number linked later
 * never starts from the last one's. It re-reads when the tab comes back into
 * focus, not on a timer: nothing on this page changes by the second.
 */
export function useReferrals(accountId: string | null) {
  const { data, error, isLoading, isValidating, mutate } = useSWR<ReferralSummary, ApiError>(
    // The account id only tells the kept answers apart. The request is the same whoever asks.
    accountId ? `${REFERRALS_KEY}#${accountId}` : null,
    () => getReferrals(),
    {
      revalidateOnFocus: true,
      dedupingInterval: 4000,
      // 401 goes to sign-in, 403 is a closed account, 409 means not linked: retrying helps none of them.
      shouldRetryOnError: (failure) => !(isApiError(failure) && [401, 403, 409].includes(failure.status)),
      errorRetryCount: 2,
    },
  );

  return { summary: data, error, isLoading, isValidating, refresh: () => mutate() };
}
