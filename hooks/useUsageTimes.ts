"use client";

import useSWR from "swr";
import { getUsageTimes, usageTimesKey } from "@/lib/api/account";
import { isApiError, type ApiError } from "@/lib/api/client";
import type { UsageTimes } from "@/lib/api/types";
import { readerTimeZone } from "./useUsageSeries";

/**
 * When the person uses Zox, over the last 90 days, for the linked account
 * `accountId`. It is read once when the page opens, and not again on a timer
 * or with the period: one more message does not change three months of
 * habits. Because nothing reads it again, the answer is kept per account:
 * another number linked meanwhile starts from its own.
 */
export function useUsageTimes(accountId: string) {
  const key = usageTimesKey(readerTimeZone());
  // The account id only tells the kept answers apart. The request is the same whoever asks.
  const { data, error, isValidating, mutate } = useSWR<UsageTimes, ApiError>(`${key}#${accountId}`, () => getUsageTimes(key), {
    revalidateOnFocus: false,
    dedupingInterval: 60_000,
    shouldRetryOnError: (failure) => !(isApiError(failure) && [401, 403, 409].includes(failure.status)),
    errorRetryCount: 2,
  });

  return { times: data, error, isValidating, refresh: () => mutate() };
}
