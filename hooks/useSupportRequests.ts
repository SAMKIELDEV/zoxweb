"use client";

import useSWR from "swr";
import { SUPPORT_KEY, getSupportRequests } from "@/lib/api/account";
import { isApiError, type ApiError } from "@/lib/api/client";
import type { SupportRequest } from "@/lib/api/types";

/**
 * The person's latest help requests, newest first. It works without a
 * linked WhatsApp number. Call `refresh` after sending a request so the new
 * one shows in the list. Call `reload` when the list on the page can no
 * longer be trusted: after a send whose answer was lost, the request may or
 * may not be in it.
 */
export function useSupportRequests() {
  const { data, error, isLoading, isValidating, mutate } = useSWR<SupportRequest[], ApiError>(
    SUPPORT_KEY,
    getSupportRequests,
    {
      revalidateOnFocus: true,
      dedupingInterval: 4000,
      // 401 goes to sign-in and 403 is a closed account: retrying helps neither.
      shouldRetryOnError: (failure) => !(isApiError(failure) && [401, 403].includes(failure.status)),
      errorRetryCount: 2,
    },
  );

  return {
    requests: data,
    error,
    isLoading,
    isValidating,
    /** Reads the list again. The one on the page stays until the new answer arrives. */
    refresh: () => mutate(),
    /**
     * Forgets the list and reads it again. Until the answer arrives the list
     * is loading, and if none arrives it has failed, with its retry. So an
     * old copy is never shown as if it were the list as it stands.
     */
    reload: () => mutate(undefined, { revalidate: true }),
  };
}
