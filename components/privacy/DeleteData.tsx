"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type SubmitEvent } from "react";
import { useSWRConfig } from "swr";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { ACCOUNT_KEY, deleteData, getAccount } from "@/lib/api/account";
import { isApiError } from "@/lib/api/client";
import type { Snapshot } from "@/lib/api/types";
import { attemptDelete, type DeleteFailure } from "@/lib/deleteAttempt";
import { formatCount } from "@/lib/format";
import { GRANT_MARKER_HOURS, LINK_SETTLE_HOURS, PAYMENT_NOTICE_DAYS, PENDING_PAYMENT_HOURS } from "@/lib/privacy";
import { ActionSection, ActionSectionSkeleton, Whose, actionRow, actionWords, linkedNumber } from "./ActionSection";

const HEADING_ID = "delete-data-heading";
const QUESTION_ID = "delete-data-question";
const WARNING_ID = "delete-data-warning";

/** The word that confirms, typed exactly. The backend asks for the same one (tests/backend-parity.test.mjs). */
const CONFIRM_WORD = "DELETE";

/** What a wrong word is answered with. */
const WRONG_WORD = `Type ${CONFIRM_WORD} in capitals to confirm.`;

/**
 * What goes and what stays (zox: docs/data-deletion.md). The purchase
 * records stay, and so do the payment providers' notices of them, which
 * can hold contact details until the backend cuts them down. `noticeDays`
 * is the backend's own number of days for that, sent with the account:
 * null means it never cuts them down, so the sentence stops at "stays
 * too". A backend that does not send it yet gets the default
 * (PAYMENT_NOTICE_DAYS in lib/privacy.ts). The team's own record of what it
 * changed on the account stays, and a scrambled marker of the number does
 * for a day at most, for the free credits. Without a linked number, help
 * requests are all there is to delete.
 */
function WhatGoes({ linked, noticeDays = PAYMENT_NOTICE_DAYS }: { linked: boolean; noticeDays?: number | null }) {
  if (!linked) return "This permanently deletes the help requests sent from this SAMKIEL ID.";
  return (
    <>
      This permanently deletes your chats, usage history, media download records, help requests, credits (bought ones
      too), the names Zox knows you by and the record of who invited you. Your number is then unlinked from this
      SAMKIEL ID, and messaging Zox again starts a new account. Purchase records are kept for accounting. The payment
      provider&apos;s own notice of each payment, which can include your name, email address and phone number, stays
      too
      {noticeDays === null
        ? "."
        : `, until it is cut down to the payment details ${formatCount(noticeDays)} days after it is processed.`}{" "}
      Our record of any change we made to your account stays as well, under an internal ID. A scrambled marker of your
      number is kept for up to {GRANT_MARKER_HOURS} hours, so free credits don&apos;t restart, and then it disappears.
    </>
  );
}

/** Why nothing was deleted: what an attempt came back with (lib/deleteAttempt.ts), or a download still running here. */
type Failure = DeleteFailure | "downloading";

const FAILURE_COPY: Record<Failure, string> = {
  offline: "Couldn't reach Zox. Check your connection and try again.",
  // 409 while the number is still linked: a payment started less than PENDING_PAYMENT_HOURS ago (lib/privacy.ts)
  // has not finished. One that was opened and never paid counts too, until those hours are up.
  payment: `A payment started in the last ${PENDING_PAYMENT_HOURS} hours hasn't finished, so nothing was deleted. Deleting opens when it does, or ${PENDING_PAYMENT_HOURS} hours after it was started.`,
  changed: `Your account changed while this page was open. Check the details above, then type ${CONFIRM_WORD} again.`,
  // 423: the number was linked less than LINK_SETTLE_HOURS ago (lib/privacy.ts). Only the number itself can delete sooner.
  "too-new": `Deleting from here opens ${LINK_SETTLE_HOURS} hours after a number is linked. To delete now, send Zox “delete my data” on WhatsApp.`,
  downloading: "Your download is still running. Let it finish, then delete.",
  unknown: "Couldn't delete your data. Try again.",
};

/** The first row's words: what the button leads to, and for whom. */
function DeleteOffer({ number }: { number: string | null }) {
  return (
    <>
      Delete what Zox holds for <Whose number={number} />.
    </>
  );
}

/** The status a failed request carries, or null when the failure is not one of the client's own. */
const statusOf = (error: unknown): number | null => (isApiError(error) ? error.status : null);

/**
 * True for every answer cached about the account apart from the account
 * itself: invites (REFERRALS_KEY), help requests (SUPPORT_KEY), the usage
 * charts and whatever else is kept under the same path.
 */
const underAccount = (key: unknown): boolean => typeof key === "string" && key.startsWith(`${ACCOUNT_KEY}/`);

interface DeleteDataProps {
  /** The linked WhatsApp number as the account holds it, or null when none is linked. */
  number: string | null;
  /** True while a download is still gathering. Deleting waits for it, so the file is whole. */
  downloading: boolean;
  /** Days the backend keeps a payment provider's notice whole, null for always; undefined when it did not say. */
  noticeDays?: number | null;
}

/**
 * Deletes what Zox holds for the person, for good, once they type DELETE.
 * With a linked number that is everything but the purchase records, the
 * payment providers' notices of them and the team's record of what it
 * changed on the account, and the number ends up unlinked.
 * Without one it is the help requests sent from this SAMKIEL ID. The
 * SAMKIEL ID itself is never touched.
 * States: ready; confirming (the question, the warning and a field that
 * takes focus; the delete button answers a wrong word with the field's
 * error, which is read out however the word was sent, and Escape or "Keep
 * my data" backs out to the first button); deleting (busy, keeps focus, and
 * nothing else in the group acts); failed (a line under the group, ready
 * for another try); deleted (one line in the row's place, which takes
 * focus).
 * Nothing is sent, and a line says why, while a download is still
 * gathering or when the account is no longer the one the word was typed
 * for. What is asked of the backend, and what each answer means, is in
 * lib/deleteAttempt.ts: after a failed request the account is read again,
 * and no longer linked means the deletion went through.
 */
export function DeleteData({ number, downloading, noticeDays }: DeleteDataProps) {
  const { mutate } = useSWRConfig();
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  const [mismatch, setMismatch] = useState(false);
  // The field's error once more, for assistive tech, when nothing else would read it out (see erase).
  const [spoken, setSpoken] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [deleted, setDeleted] = useState<"everything" | "requests" | null>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLParagraphElement>(null);
  const alertRef = useRef<HTMLParagraphElement>(null);
  const opened = useRef(false);
  // The account on the page when the word was typed. A word typed for one
  // account must never delete another.
  const typedFor = useRef<string | null>(null);

  // Focus follows the step: into the field when the question opens, back to
  // the first button when it closes, and onto the closing line once the
  // data is gone, because both buttons have left the page by then.
  useEffect(() => {
    if (confirming) {
      opened.current = true;
      fieldRef.current?.focus();
    } else if (opened.current) {
      (deleted ? doneRef : openRef).current?.focus();
    }
  }, [confirming, deleted]);

  // A download that has finished no longer stands in the way.
  const shown = failure === "downloading" && !downloading ? null : failure;

  // The line about a failure lands under the buttons, where a phone's
  // keyboard can cover it, so bring it into view.
  useEffect(() => {
    if (shown) alertRef.current?.scrollIntoView({ block: "nearest" });
  }, [shown]);

  /**
   * The account as it is this second, handed on to every page that reads
   * it. Throws when it cannot be read. (The account hook's own refresh
   * cannot serve here: when its read fails it answers with the snapshot it
   * already had, and this decision must not be made from old data.)
   */
  async function readAccount(): Promise<Snapshot> {
    try {
      // The client hands back null for an answer it could not read.
      const snapshot: Snapshot | null = await getAccount();
      if (!snapshot) throw new Error("The account came back empty");
      void mutate<Snapshot>(ACCOUNT_KEY, snapshot, { revalidate: false });
      return snapshot;
    } catch (error) {
      // A closed account: let the dashboard's own check hear of it, so this
      // page takes its closed-account branch as every other does.
      if (statusOf(error) === 403) void mutate(ACCOUNT_KEY);
      throw error;
    }
  }

  function close() {
    if (busy) return;
    setConfirming(false);
    setTyped("");
    setMismatch(false);
    setSpoken("");
    setFailure(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && !event.nativeEvent.isComposing) close();
  }

  /** The account is not the one the word was typed for: nothing is deleted, and the word is asked for again. */
  function askAgain() {
    setTyped("");
    setFailure("changed");
    fieldRef.current?.focus();
  }

  async function erase(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (typed.trim() !== CONFIRM_WORD) {
      setMismatch(true);
      // Moving focus into the field is what gets its error read out. After
      // Enter in the field itself, focus is already there and nothing
      // moves, so the words go to the status line under the field. A line
      // that does not change is not read again, so every other time the
      // words carry a no-break space at the end: unseen, unspoken, and
      // enough of a change for the whole line to be read out once more.
      if (document.activeElement === fieldRef.current) {
        setSpoken((last) => (last === WRONG_WORD ? `${WRONG_WORD}\u00A0` : WRONG_WORD));
      } else {
        fieldRef.current?.focus();
      }
      return;
    }
    // The page can change under the word: a number linked or unlinked
    // elsewhere shows up here within seconds.
    if (typedFor.current !== number) return askAgain();
    // Deleting under a download would leave the file short of what it promised.
    if (downloading) return setFailure("downloading");

    setBusy(true);
    setFailure(null);
    const outcome = await attemptDelete(number, {
      read: async () => linkedNumber(await readAccount()),
      remove: deleteData,
      statusOf,
    });
    setBusy(false);
    if (outcome === "changed") return askAgain();
    if (outcome !== "deleted") return setFailure(outcome);

    // Nothing read before this is true any more. The account is re-read
    // where it stands. Everything else cached about it is dropped, not just
    // revalidated: no page that reads those answers is open here, so a
    // revalidation alone would leave them in the cache, and Help or
    // Referrals would open on what was just deleted.
    void mutate(ACCOUNT_KEY);
    void mutate(underAccount, undefined, { revalidate: true });
    setDeleted(number === null ? "requests" : "everything");
    setConfirming(false);
    setTyped("");
  }

  if (deleted) {
    return (
      <ActionSection id={HEADING_ID} title="Delete your data">
        <p ref={doneRef} role="status" tabIndex={-1} className="border-y border-line py-4 text-base text-ink">
          {deleted === "everything" ? "Your data has been deleted." : "Your help requests have been deleted."} Your
          SAMKIEL ID is still yours.
        </p>
      </ActionSection>
    );
  }

  return (
    <ActionSection id={HEADING_ID} title="Delete your data" note={<WhatGoes linked={number !== null} noticeDays={noticeDays} />}>
      {!confirming ? (
        <div className={actionRow}>
          <p className={actionWords}>
            <DeleteOffer number={number} />
          </p>
          <Button
            ref={openRef}
            variant="secondary"
            onClick={() => setConfirming(true)}
            className="w-full shrink-0 sm:w-auto"
          >
            Delete my data
          </Button>
        </div>
      ) : (
        <div
          role="group"
          aria-labelledby={QUESTION_ID}
          aria-describedby={WARNING_ID}
          onKeyDown={onKeyDown}
          className="border-y border-line py-4"
        >
          <p id={QUESTION_ID} className="wrap-break-word text-base text-ink">
            Delete what Zox holds for <Whose number={number} />?
          </p>
          <p id={WARNING_ID} className="mt-2 text-sm text-ink-2">
            <span className="font-medium text-ink">This cannot be undone.</span> If you want a copy, download your data
            first.
          </p>
          <form onSubmit={(event) => void erase(event)} className="mt-4">
            <Field
              ref={fieldRef}
              id="delete-confirm"
              label={`Type ${CONFIRM_WORD} to confirm`}
              value={typed}
              onChange={(event) => {
                setTyped(event.target.value);
                typedFor.current = number;
                setMismatch(false);
                setSpoken("");
              }}
              error={mismatch ? WRONG_WORD : undefined}
              readOnly={busy}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="sm:max-w-80"
            />
            {/* In the page from the moment the form opens, so a screen reader announces the words when they arrive. */}
            <p role="status" aria-atomic="true" className="sr-only">
              {spoken}
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              {/* Never disabled: until the word is right, a press says what is missing. */}
              <Button type="submit" variant="danger" busy={busy} busyLabel="Deleting your data" className="w-full sm:w-auto">
                Delete my data for good
              </Button>
              {/* While deleting it ignores presses, as close() does, but keeps its place in the tab order. */}
              <Button variant="quiet" aria-disabled={busy || undefined} onClick={close} className="w-full sm:w-auto">
                Keep my data
              </Button>
            </div>
          </form>
        </div>
      )}
      {shown ? (
        <p ref={alertRef} role="alert" className="mt-3 text-sm text-danger">
          {FAILURE_COPY[shown]}
        </p>
      ) : null}
    </ActionSection>
  );
}

/** Loading placeholder: the section as it stands for a linked number, before the question is asked. */
export function DeleteDataSkeleton() {
  return <ActionSectionSkeleton note={<WhatGoes linked />} words={<DeleteOffer number="" />} buttonWidth="sm:w-36" />;
}
