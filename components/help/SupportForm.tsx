"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type RefObject, type SubmitEvent } from "react";
import { Button } from "@/components/ui/Button";
import { RadioInput, radioLabelFocus } from "@/components/ui/RadioInput";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { TextArea } from "@/components/ui/TextArea";
import { TextLink } from "@/components/ui/TextLink";
import { sendSupportRequest } from "@/lib/api/account";
import { NETWORK_ERROR, isApiError, type ApiError } from "@/lib/api/client";
import type { Snapshot, SupportRequestInput, SupportTopic, Transaction } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { creditCount, formatCount, formatWhen, isoTimestamp } from "@/lib/format";
import { purchaseAmount, statusWord } from "@/lib/purchases";
import { PURCHASE_TOPICS, SUPPORT_MESSAGE_MAX, SUPPORT_MESSAGE_MIN, SUPPORT_TOPICS } from "@/lib/support";

/** How many of the newest purchases the form offers to choose from. */
const PURCHASE_CHOICES = 5;

/** The count under the box shows once the message is within this many characters of the limit. */
const COUNT_WITHIN = 100;

/** How long typing has to pause before the count is read out. */
const COUNT_PAUSE_MS = 1000;

type Failure = "invalid" | "purchase" | "closed" | "limit" | "offline" | "unknown";

/** Why a send failed, from its status alone. `withPurchase` says whether the request named a purchase. */
function failureFor(error: unknown, withPurchase: boolean): Failure {
  if (!isApiError(error)) return "unknown";
  // The form checks the topic and the message itself, so a refusal of a
  // request that named a purchase is most likely about that purchase.
  if (error.status === 400) return withPurchase ? "purchase" : "invalid";
  if (error.status === 403) return "closed";
  if (error.status === 429) return "limit";
  if (error.status === NETWORK_ERROR) return "offline";
  return "unknown";
}

const FAILURE_COPY: Record<Failure, string> = {
  invalid: "Couldn't send that. Check the form and try again.",
  purchase: "Couldn't send that. Check your message and the purchase you chose, then try again.",
  closed: "This account can't send requests right now.",
  limit: "You've sent as many requests as one day allows. We'll answer those first.",
  // The last two are sends whose answer was lost, so the request may have
  // been saved all the same. Neither says to try again straight away: a
  // second send would be a second request, counted against the day's limit.
  offline: "Couldn't reach Zox. Your request may still have been sent, so check Your requests before sending again.",
  unknown: "Couldn't confirm your request was sent. It may have been, so check Your requests before sending again.",
};

/**
 * What is wrong with the message as it stands, or undefined when it can
 * be sent. `text` is already trimmed, which is how the backend counts it.
 */
function messageProblem(text: string): string | undefined {
  if (text.length === 0) return "Tell us what happened.";
  if (text.length < SUPPORT_MESSAGE_MIN) return `Tell us a little more: at least ${SUPPORT_MESSAGE_MIN} characters.`;
  if (text.length > SUPPORT_MESSAGE_MAX) return `Keep it to ${formatCount(SUPPORT_MESSAGE_MAX)} characters or fewer.`;
  return undefined;
}

/** The line under the box once the message is close to the limit or past it. Null while it is well short. */
function countLine(length: number): string | null {
  const left = SUPPORT_MESSAGE_MAX - length;
  if (left > COUNT_WITHIN) return null;
  const characters = (count: number) => `${formatCount(count)} ${count === 1 ? "character" : "characters"}`;
  return left >= 0 ? `${characters(left)} left` : `${characters(-left)} over the limit`;
}

/** The email a reply goes to, which is the SAMKIEL ID's. Null when the account is not loaded or holds none. */
function replyEmail(account: Snapshot | undefined): string | null {
  const email: string | undefined = account?.identity.email;
  return email?.trim() || null;
}

/** The purchases the form offers: the newest few of a linked account, and the one the person came here about. None otherwise. */
function offeredPurchases(account: Snapshot | undefined, askedAbout: string | null): Transaction[] {
  if (!account?.linked) return [];
  return account.transactions.filter((item, place) => place < PURCHASE_CHOICES || item.id === askedAbout);
}

/** The topic a link to this form chose, if it is one of ours. */
const topicFrom = (value: string | null): SupportTopic | null => SUPPORT_TOPICS.find((topic) => topic.value === value)?.value ?? null;

/**
 * Scrolls so `element` starts at the top of the window, clear of the bar the
 * shell keeps there on phones, unless all of it is already in view. Unlike
 * the browser's own "nearest", it shows the start of something taller than
 * the window, which is where a group's question and its error are.
 */
function bringToTop(element: HTMLElement): void {
  const box = element.getBoundingClientRect();
  const clear = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  if (box.top < clear || box.bottom > window.innerHeight) element.scrollIntoView({ block: "start" });
}

/** A fieldset's legend, and the label that stands in for one when there is nothing to choose. */
const groupLabel = "text-sm font-medium text-ink";

/** A radio group's options: rows separated by hairlines, as Billing's packages are. */
const optionRows = "mt-3 divide-y divide-line border-y border-line";
const optionRow = cn(
  "flex cursor-pointer items-center gap-4 px-3 py-4 transition-colors duration-(--dur-fast) ease-zox",
  "hover:bg-wash has-[:checked]:bg-wash",
  radioLabelFocus,
);

/** A quiet line of guidance. */
const note = "max-w-[52ch] text-sm text-ink-2";

interface NoPurchasesProps {
  account: Snapshot | undefined;
  accountError: ApiError | undefined;
  retrying: boolean;
  onRetry: () => void;
  /** The block these lines sit in. It takes focus when a retry works and the failed state is replaced. */
  focusAfter: RefObject<HTMLElement | null>;
}

/**
 * Stands where the purchase choices would be and says why there are none:
 * the account could not be loaded (with a retry), no WhatsApp number is
 * linked (with the way to link one), or the account has bought nothing.
 * Each says what to do instead, since the request can still be sent.
 * When a retry works, the choices or one of the other lines take the failed
 * state's place, and focus goes to `focusAfter`, the block they all sit in.
 * ErrorState's own choice, the top of the page, would take a keyboard user
 * out of the form they are filling in.
 */
function NoPurchases({ account, accountError, retrying, onRetry, focusAfter }: NoPurchasesProps) {
  return (
    <div>
      <p className={groupLabel}>Which purchase?</p>
      {!account ? (
        <ErrorState
          message={
            accountError?.status === NETWORK_ERROR
              ? "Couldn't reach Zox. Check your connection and try again, or say which purchase in your message."
              : "Couldn't load your purchases. Try again, or say which purchase in your message."
          }
          onRetry={onRetry}
          retrying={retrying}
          className="mt-3 border-y border-line"
          focusAfter={focusAfter}
        />
      ) : !account.linked ? (
        <p className={cn(note, "mt-3")}>
          Purchases belong to a WhatsApp number. <TextLink href="/dashboard">Link yours on Home</TextLink> to choose
          one here, or say which purchase in your message.
        </p>
      ) : (
        <p className={cn(note, "mt-3")}>
          This account has no purchases yet. If you paid, say when and how much in your message.
        </p>
      )}
    </div>
  );
}

interface SupportFormProps {
  /** The account, or undefined when it could not be loaded. The form sends without it. */
  account: Snapshot | undefined;
  /** Why the account could not be loaded, if it could not. */
  accountError: ApiError | undefined;
  /** True while the account is being asked for again. */
  accountRetrying: boolean;
  /** Reads the account again: on a retry, or when a send shows the page is out of date. */
  onRefreshAccount: () => void;
  /** Called once a request has been sent, so the list of requests can read itself again. */
  onSent: () => void;
  /**
   * Called when a send got no answer, or one that settles nothing. The
   * request may have been saved all the same, so the list of requests has to
   * be read afresh: the form then asks the person to check it.
   */
  onAnswerLost: () => void;
}

/**
 * The request form: what it is about, which purchase (for a refund or a
 * payment problem), and what happened. One primary button sends it.
 *
 * Sending needs nothing from the account, so the form works with or without
 * a linked number, and even when the account could not be loaded. The
 * account only adds the purchases to choose from and the email a reply goes
 * to.
 *
 * A link can open it with the topic and the purchase already chosen: the
 * Purchase page does ("Ask about this purchase", askAboutPurchasePath in
 * lib/paths.ts). Both are only a first choice, checked against what the form
 * offers.
 *
 * States:
 * - ready: nothing is marked until the first press of Send
 * - stopped by a check: each problem is written at its own control, focus
 *   moves to the first of them, and from then on the messages follow the
 *   edits
 * - sending: the button is busy and keeps focus, and the message box is
 *   read-only, so nothing can be typed that the clearing form would lose
 * - sent: the form clears and a line says where the reply will go
 * - failed: a line above the button says what to do; what was written
 *   stays. The line takes focus, unless the person has moved focus to
 *   something else, and then it is only brought into view
 * - answer lost (no answer came back, or one that settles nothing): as
 *   failed, but the request may have been saved, so the list of requests is
 *   read afresh and the line says to check it before sending again
 * Where the purchase choices go there is always something for a refund or a
 * payment problem: the choices, or one line on why there are none.
 */
export function SupportForm({
  account,
  accountError,
  accountRetrying,
  onRefreshAccount,
  onSent,
  onAnswerLost,
}: SupportFormProps) {
  const link = useSearchParams();
  const askedAbout = link.get("purchase");
  const [topic, setTopic] = useState<SupportTopic | null>(() => topicFrom(link.get("topic")));
  /** The chosen purchase's id. Empty means "Not about one purchase". */
  const [purchaseId, setPurchaseId] = useState(askedAbout ?? "");
  const [message, setMessage] = useState("");
  /** True once a press of Send has been stopped by the checks. Until then nothing is marked as wrong. */
  const [checked, setChecked] = useState(false);
  /** The control to move focus to after a stopped send. A new object each time, so the same control can take it twice. */
  const [stopped, setStopped] = useState<{ at: "topic" | "message" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  /** Set when a request has gone, with the email its reply will go to. */
  const [sent, setSent] = useState<{ email: string | null } | null>(null);
  const [spokenCount, setSpokenCount] = useState("");

  const topicGroup = useRef<HTMLFieldSetElement>(null);
  /** The block for "Which purchase?": the choices, or the line that stands in for them. */
  const purchaseBlock = useRef<HTMLDivElement>(null);
  const messageBox = useRef<HTMLTextAreaElement>(null);
  const failureLine = useRef<HTMLParagraphElement>(null);
  const sentLine = useRef<HTMLDivElement>(null);
  const sendButton = useRef<HTMLButtonElement>(null);

  const text = message.trim();
  const aboutPurchase = topic !== null && PURCHASE_TOPICS.includes(topic);
  const purchases = offeredPurchases(account, askedAbout);
  // Only a purchase that is on offer right now is ever sent.
  const purchase = aboutPurchase ? (purchases.find((item) => item.id === purchaseId) ?? null) : null;
  const hasOlderPurchases = account?.linked === true && account.transactions.length > purchases.length;
  const email = replyEmail(account);

  const topicError = checked && !topic ? "Choose what this is about." : undefined;
  const messageError = checked ? messageProblem(text) : undefined;
  const count = countLine(text.length);
  const overLimit = text.length > SUPPORT_MESSAGE_MAX;

  // A stopped send puts focus on the first control that needs fixing. In an
  // effect, so its error is already on the page to be read out with it.
  useEffect(() => {
    if (!stopped) return;
    if (stopped.at === "topic") {
      // The error sits above the first topic, under the question. Bring the
      // group into view from its start, not just the radio that takes focus.
      topicGroup.current?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
      if (topicGroup.current) bringToTop(topicGroup.current);
    } else {
      messageBox.current?.focus();
    }
  }, [stopped]);

  // A failed send is said on the line above the button. The line takes focus
  // when focus is free or still on the button that was pressed. Focus the
  // person has moved elsewhere, back into the box say, is left where it is,
  // and the line is only brought into view: it is an alert, so it is read
  // out either way.
  useEffect(() => {
    if (!failure) return;
    const active = document.activeElement;
    if (!active || active === document.body || active === sendButton.current) failureLine.current?.focus();
    else failureLine.current?.scrollIntoView({ block: "nearest" });
  }, [failure]);

  // The count changes with every key. Read out that often it would talk
  // over the typing, so assistive tech gets it once the typing pauses.
  useEffect(() => {
    const timer = window.setTimeout(() => setSpokenCount(count ?? ""), COUNT_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [count]);

  // When the form clears, the purchase choices leave the page. If focus was
  // on one of them it has nowhere to be, so it goes to the button. The form
  // is shorter now too, so make sure the line that says it went is in view.
  useEffect(() => {
    if (!sent) return;
    const active = document.activeElement;
    if (!active || active === document.body) sendButton.current?.focus({ preventScroll: true });
    sentLine.current?.scrollIntoView({ block: "nearest" });
  }, [sent]);

  /** An edit starts a new attempt: what was said about the last one no longer applies. */
  const clearNotices = () => {
    setFailure(null);
    setSent(null);
  };

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    clearNotices();

    if (!topic || messageProblem(text)) {
      setChecked(true);
      setStopped({ at: topic ? "message" : "topic" });
      return;
    }

    const input: SupportRequestInput = { topic, message: text };
    if (purchase) input.transactionId = purchase.id;

    setBusy(true);
    try {
      await sendSupportRequest(input);
    } catch (caught) {
      setBusy(false);
      // 401 is already on its way to sign-in: say nothing.
      if (isApiError(caught) && caught.status === 401) return;
      const reason = failureFor(caught, input.transactionId !== undefined);
      // The account closed, or the purchase is no longer this account's:
      // the page is out of date, so read the account again.
      if (reason === "closed" || reason === "purchase") onRefreshAccount();
      // No answer came back, or one that settles nothing, so the request
      // may have been saved all the same, and the backend cannot tell a
      // second send from a new request. Have the list read afresh: the line
      // this failure shows sends the person there before they press Send
      // again.
      if (reason === "offline" || reason === "unknown") onAnswerLost();
      setFailure(reason);
      return;
    }

    setBusy(false);
    setTopic(null);
    setPurchaseId("");
    setMessage("");
    setChecked(false);
    setSent({ email });
    onSent();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
      <fieldset ref={topicGroup} className="min-w-0">
        <legend className={groupLabel}>What is this about?</legend>
        {/* Each topic is described by this line, not the group around them: focus lands on a
            topic, and not every screen reader reads a group's description out there. */}
        {topicError ? (
          <p id="support-topic-error" className="mt-2 text-sm text-danger">
            {topicError}
          </p>
        ) : null}
        <div className={optionRows}>
          {SUPPORT_TOPICS.map((option) => (
            <label key={option.value} className={optionRow}>
              <RadioInput
                name="support-topic"
                value={option.value}
                checked={topic === option.value}
                required
                aria-describedby={topicError ? "support-topic-error" : undefined}
                onChange={() => {
                  setTopic(option.value);
                  clearNotices();
                }}
              />
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-base text-ink">{option.label}</span>
                <span className="text-sm text-ink-2">{option.detail}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {aboutPurchase ? (
        // One block whichever of the two is in it, so it is still on the page
        // to take focus when a retry works and the failed state is replaced
        // (NoPurchases). tabIndex -1: it is a landing spot, not a control, so
        // it shows no focus ring.
        <div ref={purchaseBlock} tabIndex={-1} className="min-w-0 outline-none">
          {purchases.length > 0 ? (
            <fieldset className="min-w-0">
              <legend className={groupLabel}>Which purchase?</legend>
              <div className={optionRows}>
                {purchases.map((item) => (
                  <label key={item.id} className={optionRow}>
                    <RadioInput
                      name="support-purchase"
                      value={item.id}
                      checked={purchase?.id === item.id}
                      onChange={() => {
                        setPurchaseId(item.id);
                        clearNotices();
                      }}
                    />
                    {/* Worded as Billing's list of purchases words them. Two lines each side at every width: this column is narrower than that list. */}
                    <span className="flex min-w-0 flex-1 items-baseline justify-between gap-4">
                      <span className="flex min-w-0 flex-col gap-1">
                        <span className="text-base text-ink">{creditCount(item.credits_added)}</span>
                        <time dateTime={isoTimestamp(item.created_at)} className="text-sm tabular-nums text-ink-2">
                          {formatWhen(item.created_at)}
                        </time>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <span className="text-sm tabular-nums text-ink">{purchaseAmount(item)}</span>
                        <span className="text-sm text-ink-2">{statusWord(item.status)}</span>
                      </span>
                    </span>
                  </label>
                ))}
                <label className={optionRow}>
                  <RadioInput
                    name="support-purchase"
                    value=""
                    checked={!purchase}
                    onChange={() => {
                      setPurchaseId("");
                      clearNotices();
                    }}
                  />
                  <span className="text-base text-ink">Not about one purchase</span>
                </label>
              </div>
              {hasOlderPurchases ? (
                <p className={cn(note, "mt-3")}>
                  These are your newest purchases. For an older one, say which in your message.
                </p>
              ) : null}
            </fieldset>
          ) : (
            <NoPurchases
              account={account}
              accountError={accountError}
              retrying={accountRetrying}
              onRetry={onRefreshAccount}
              focusAfter={purchaseBlock}
            />
          )}
        </div>
      ) : null}

      <div>
        {/* Read-only while sending. The form clears once the request has gone, and anything typed
            in the meantime would be cleared with it, unsent. */}
        <TextArea
          ref={messageBox}
          id="support-message"
          name="message"
          label="What happened?"
          hint={`${SUPPORT_MESSAGE_MIN} to ${formatCount(SUPPORT_MESSAGE_MAX)} characters. Don't include passwords or card numbers.`}
          error={messageError}
          value={message}
          required
          readOnly={busy}
          onChange={(event) => {
            setMessage(event.target.value);
            clearNotices();
          }}
        />
        {/* Sighted readers get the count as it changes; it is hidden from assistive tech, which gets the paused copy below. */}
        {count ? (
          <p aria-hidden="true" className={cn("mt-2 text-sm tabular-nums", overLimit ? "text-danger" : "text-ink-2")}>
            {count}
          </p>
        ) : null}
        {/* Kept in the page while empty, so a screen reader announces the count when it arrives. */}
        <p role="status" className="sr-only">
          {spokenCount}
        </p>
      </div>

      <div>
        {/* Kept in the page while empty, so a screen reader announces the line when it arrives. */}
        <div ref={sentLine} role="status">
          {sent ? (
            <p className="mb-4 max-w-[52ch] text-sm text-positive">
              Request sent. We&apos;ll reply to{" "}
              {sent.email ? (
                // One piece, full stop included, so the address moves to the next line whole before it is ever broken.
                <span className="inline-block max-w-full break-all">{sent.email}.</span>
              ) : (
                "the email on your SAMKIEL ID."
              )}
            </p>
          ) : null}
        </div>
        {failure ? (
          <p ref={failureLine} role="alert" tabIndex={-1} className="mb-4 max-w-[52ch] text-sm text-danger">
            {FAILURE_COPY[failure]}
          </p>
        ) : null}
        <Button ref={sendButton} type="submit" variant="primary" busy={busy} busyLabel="Sending" className="w-full sm:w-auto">
          Send request
        </Button>
        <p className={cn(note, "mt-3")}>
          {email ? (
            <>
              Replies go to your SAMKIEL ID email,{" "}
              <span className="inline-block max-w-full break-all text-ink">{email}.</span>
            </>
          ) : (
            "Replies go to the email on your SAMKIEL ID."
          )}
        </p>
      </div>
    </form>
  );
}

/** A topic's detail line longer than this wraps to a second line on a phone. */
const DETAIL_WRAPS_OVER = 40;

/**
 * Loading placeholder, laid out like the form as it first shows: the four
 * topics, the box with its label and hint, the button and the line under
 * it. Each bar is one line of the text it stands for, or two where that
 * text wraps on a phone (the longest topic detail, the hint, and the line
 * under the button, where the email moves down whole).
 */
export function SupportFormSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-8">
      <div>
        <Skeleton className="h-lh w-36 text-sm" />
        <ul className={optionRows}>
          {SUPPORT_TOPICS.map((option) => (
            <li key={option.value} className="flex items-center gap-4 px-3 py-4">
              <Skeleton className="size-5 shrink-0 rounded-full" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Skeleton className="h-lh w-40 max-w-full text-base" />
                <Skeleton
                  className={cn(
                    "text-sm",
                    option.detail.length > DETAIL_WRAPS_OVER ? "h-[2lh] w-full sm:h-lh sm:w-96" : "h-lh w-44 max-w-full",
                  )}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-lh w-28 text-sm" />
        {/* The box: five lines of text and its padding, as TextArea draws it. */}
        <Skeleton className="h-36.5 w-full rounded-md" />
        <Skeleton className="h-[2lh] w-full text-sm sm:h-lh sm:w-96" />
      </div>
      <div>
        <Skeleton className="h-11 w-full rounded-md sm:w-36" />
        <Skeleton className="mt-3 h-[2lh] w-full text-sm sm:h-lh sm:w-96" />
      </div>
    </div>
  );
}
