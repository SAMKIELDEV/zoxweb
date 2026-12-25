"use client";

import { mainColumn, pageColumns } from "@/components/shell/layout";
import { LoadingRegion } from "@/components/ui/Skeleton";
import { useAccount } from "@/hooks/useAccount";
import { useSupportRequests } from "@/hooks/useSupportRequests";
import { HELP_FORM_ID } from "@/lib/paths";
import { ContactRows } from "./ContactRows";
import { HelpFaqs } from "./HelpFaqs";
import { SupportForm, SupportFormSkeleton } from "./SupportForm";
import { SupportRequests } from "./SupportRequests";

/** The side column stacks its blocks with the same gaps as the main one. */
const sideColumn = mainColumn;

/**
 * Help: common questions and the request form in the main column, the
 * person's requests and the contact rows beside them from 1280px and under
 * them below that. The questions and the contact rows need no data, so they
 * are on the page in every state. The rest, by the state of the account:
 * - loading: the form and the list of requests as skeletons
 * - failed: the form is still there, because sending a request needs
 *   nothing from the account, and Help is where people come when something
 *   else is broken. Only its purchase choices say they could not be loaded,
 *   with a retry
 * - not linked: the form, with no purchases to choose and a line saying why
 * - linked: the form, offering the newest purchases for a refund or a
 *   payment problem
 * - closed (403): no form and no list, only the questions and the contact
 *   rows; the shell already says why
 * The list of requests comes from its own request and has its own loading,
 * failed and empty states (SupportRequests). Sending a request reads it
 * again. A send whose answer was lost may have been saved all the same, and
 * the form then asks the person to check the list. So the list is forgotten
 * and read afresh: an old copy, shown as if it were current, would say the
 * request is not there.
 */
export function HelpContent() {
  const { snapshot, error, isValidating, refresh } = useAccount();
  const support = useSupportRequests();

  const closed = error?.status === 403;
  // The account has answered, with a snapshot or with a failure. A 401 is
  // already on its way to the sign-in page, so it stays as loading.
  const settled = snapshot !== undefined || (error !== undefined && error.status !== 401);

  return (
    <div className={pageColumns}>
      <div className={mainColumn}>
        <HelpFaqs canSend={!closed} />
        {closed ? null : (
          <section id={HELP_FORM_ID} aria-labelledby="help-send-heading" className="scroll-mt-6">
            <h2 id="help-send-heading" className="mb-6 text-lg font-semibold text-ink">
              Send a request
            </h2>
            {settled ? (
              <SupportForm
                account={snapshot}
                accountError={error}
                accountRetrying={isValidating}
                onRefreshAccount={() => void refresh()}
                onSent={() => void support.refresh()}
                onAnswerLost={() => void support.reload()}
              />
            ) : (
              <LoadingRegion label="Loading the request form">
                <SupportFormSkeleton />
              </LoadingRegion>
            )}
          </section>
        )}
      </div>

      <div className={sideColumn}>
        {closed ? null : (
          // Until the account has answered, the list waits as a skeleton
          // too, so a closed account never sees it flash by.
          <SupportRequests
            requests={settled ? support.requests : undefined}
            error={settled ? support.error : undefined}
            retrying={support.isValidating}
            onRetry={() => void support.refresh()}
          />
        )}
        <ContactRows />
      </div>
    </div>
  );
}
