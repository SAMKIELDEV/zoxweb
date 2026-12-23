"use client";

import { motion, useReducedMotion } from "motion/react";
import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { TextLink } from "@/components/ui/TextLink";
import { NETWORK_ERROR, type ApiError } from "@/lib/api/client";
import type { SupportRequest } from "@/lib/api/types";
import { formatWhen, isoTimestamp } from "@/lib/format";
import { duration, ease, listStagger, reducedFade } from "@/lib/motion";
import { TRANSACTION_ID, paymentStatusPath } from "@/lib/paths";
import { requestStatusWord, topicWord } from "@/lib/support";

/** The backend returns at most this many requests and has no further pages. */
const BACKEND_LIMIT = 10;

/** How many rows the loading placeholder shows. */
const SKELETON_ROWS = 2;

/**
 * One row per request, newest first: what it was about, whether it is
 * still open, when it was sent and, when it named a purchase, the way to
 * that purchase. What the person wrote is not here: the backend does not
 * send it back. The rows arrive with the same stagger as the activity
 * lists, and a request sent while the page is open slides in alone.
 */
function RequestRows({ requests }: { requests: SupportRequest[] }) {
  const reduced = useReducedMotion();
  const row = {
    hidden: { opacity: 0, y: reduced ? 0 : 6 },
    shown: { opacity: 1, y: 0, transition: reduced ? reducedFade : { duration: duration.base, ease } },
  };

  return (
    // role="list": Safari drops list semantics from a list with no markers.
    <motion.ul
      role="list"
      initial="hidden"
      animate="shown"
      variants={{ shown: { transition: { staggerChildren: reduced ? 0 : listStagger } } }}
      className="divide-y divide-line border-y border-line"
    >
      {requests.map((request) => {
        const topic = topicWord(request.topic);
        const when = formatWhen(request.createdAt);
        // Only a reference shaped like one is linked: the purchase page refuses anything else.
        const purchaseId =
          request.transactionId && TRANSACTION_ID.test(request.transactionId) ? request.transactionId : null;
        return (
          <motion.li key={request.id} variants={row} className="py-4">
            <div className="flex items-baseline justify-between gap-4">
              <span className="min-w-0 wrap-break-word text-base text-ink">{topic}</span>
              <span className="shrink-0 text-sm text-ink-2">{requestStatusWord(request.status)}</span>
            </div>
            <time dateTime={isoTimestamp(request.createdAt)} className="mt-1 block text-sm tabular-nums text-ink-2">
              {when}
            </time>
            {purchaseId ? (
              // On its own line and 44px tall, so it is easy to tap. The
              // negative margin gives back the space that height adds under
              // the words, so the row's lower padding matches its upper.
              <TextLink href={paymentStatusPath(purchaseId)} className="-mb-3 flex min-h-11 w-fit items-center text-sm">
                View purchase
                {/* Several rows can carry this link, so a screen reader also hears which request it belongs to. */}
                <span className="sr-only">{when ? `, ${topic}, ${when}` : `, ${topic}`}</span>
              </TextLink>
            ) : null}
          </motion.li>
        );
      })}
    </motion.ul>
  );
}

/**
 * Loading placeholder. Each row is laid out like a real one without a
 * purchase link, and each bar is one line of the text it stands for, so a
 * row is the same height as the real thing at every width.
 */
function RequestRowsSkeleton() {
  return (
    <ul aria-hidden="true" className="divide-y divide-line border-y border-line">
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <li key={index} className="py-4">
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-lh w-36 text-base" />
            <Skeleton className="h-lh w-12 shrink-0 text-sm" />
          </div>
          <Skeleton className="mt-1 h-lh w-32 text-sm" />
        </li>
      ))}
    </ul>
  );
}

interface SupportRequestsProps {
  /** The person's requests, newest first. Undefined until the first answer arrives. */
  requests: SupportRequest[] | undefined;
  /** Why the list could not be loaded, if it could not. */
  error: ApiError | undefined;
  /** True while the list is being asked for again. */
  retrying: boolean;
  onRetry: () => void;
}

/**
 * The person's latest help requests, under their own heading. The list
 * comes from its own request (useSupportRequests), so it has its own states:
 * - loading: two skeleton rows
 * - failed: one line and a retry
 * - empty: one line saying none have been sent
 * - some requests: the rows, plus a line once the list is as long as the
 *   backend lets it get
 * A closed account (403) renders nothing; the shell already says why. A 401
 * keeps the skeleton, since sign-in is already on its way.
 * After a send whose answer was lost the list starts again from loading
 * (HelpContent), because the form sends the person here to see whether the
 * request arrived. The failed line can then be read out straight after the
 * form's own, so it names the list: "try again" alone would sound like
 * advice to send again.
 */
export function SupportRequests({ requests, error, retrying, onRetry }: SupportRequestsProps) {
  if (!requests && error?.status === 403) return null;

  return (
    <section aria-labelledby="help-requests-heading">
      <h2 id="help-requests-heading" className="mb-4 text-lg font-semibold text-ink">
        Your requests
      </h2>
      {requests ? (
        requests.length === 0 ? (
          <EmptyState message="No requests yet. Ones you send show up here." className="border-y border-line" />
        ) : (
          <>
            <RequestRows requests={requests} />
            {requests.length >= BACKEND_LIMIT ? (
              <p className="mt-3 text-sm text-ink-2">Showing your {BACKEND_LIMIT} most recent requests.</p>
            ) : null}
          </>
        )
      ) : error && error.status !== 401 ? (
        <ErrorState
          message={
            error.status === NETWORK_ERROR
              ? "Couldn't load your requests. Check your connection and try again."
              : "Couldn't load your requests. Try again."
          }
          onRetry={onRetry}
          retryLabel={retrying ? "Trying again" : "Try again"}
          className="border-y border-line"
        />
      ) : (
        <LoadingRegion label="Loading your requests">
          <RequestRowsSkeleton />
        </LoadingRegion>
      )}
    </section>
  );
}
