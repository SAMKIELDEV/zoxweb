/**
 * One attempt to delete a person's data from Privacy & data: what is asked
 * of the backend, in what order, and what the page should say about each
 * answer. Deleting cannot be undone, so after a request that failed the
 * page goes by what the account reads as now, not by the failure alone.
 * components/privacy/DeleteData.tsx gives it the requests to make.
 * No imports, so the tests can load this file as it is
 * (tests/delete-attempt.test.mjs).
 */

/** The status of a request that never got an answer (NETWORK_ERROR in lib/api/client.ts). */
export const NO_ANSWER = 0;

/**
 * Why an attempt deleted nothing: the request never got an answer, a recent
 * payment has not finished, the account is no longer the one the page
 * showed, the number was linked too recently, or the backend could not say.
 */
export type DeleteFailure = "offline" | "payment" | "changed" | "too-new" | "unknown";

export interface DeleteRequests {
  /**
   * Reads the account as it is now and gives the WhatsApp number linked to
   * it, or null when none is linked. Throws when the account cannot be read.
   */
  read: () => Promise<string | null>;
  /** Asks the backend to delete, naming the number the page showed (null when it showed none). */
  remove: (expected: string | null) => Promise<unknown>;
  /** The status a failed request carries: NO_ANSWER when it never got one, null when the failure is not a request's. */
  statusOf: (error: unknown) => number | null;
}

/**
 * What to say about a request that did not go through, going by its status
 * alone. Null means say nothing: a 401 is already on its way to sign-in.
 */
function failureFor(status: number | null): "offline" | "unknown" | null {
  if (status === 401) return null;
  return status === NO_ANSWER ? "offline" : "unknown";
}

/**
 * One attempt to delete, start to finish. `expected` is the number the page
 * said the deletion was for (null when none is linked). Resolves to
 * "deleted", to what went wrong, or to null when there is nothing to say.
 * It never throws.
 */
export async function attemptDelete(
  expected: string | null,
  { read, remove, statusOf }: DeleteRequests,
): Promise<"deleted" | DeleteFailure | null> {
  // Look first. The page re-reads the account every few seconds, so it can
  // be a moment behind (a number linked or unlinked on WhatsApp just now),
  // and the backend deletes for the account as it is, not as it was
  // described on the page.
  let current: string | null;
  try {
    current = await read();
  } catch (error) {
    return failureFor(statusOf(error));
  }
  if (current !== expected) return "changed";

  try {
    // The number goes with the request, so the backend refuses (412) if the
    // account stopped being this one in the moment since the look above.
    await remove(expected);
    return "deleted";
  } catch (error) {
    const status = statusOf(error);
    const said = failureFor(status);
    if (said === null) return null;
    // Two answers that mean nothing was deleted, whatever the account reads as now.
    if (status === 412) return "changed";
    if (status === 423) return "too-new";
    // A request that failed may still have deleted (one that timed out,
    // say), and a 409 means either that a recent payment has not finished
    // or that the number is no longer linked. So read the account again
    // and go by what it says now.
    let now: string | null;
    try {
      now = await read();
    } catch (unread) {
      // Nothing fresh to go by, so claim nothing beyond the failure itself.
      return failureFor(statusOf(unread)) === null ? null : said;
    }
    if (expected !== null && now === null) return "deleted";
    if (status === 409 && now !== null) return "payment";
    return said;
  }
}
