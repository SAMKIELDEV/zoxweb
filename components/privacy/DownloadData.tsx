"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { getDataExport, type ExportListName } from "@/lib/api/account";
import { NETWORK_ERROR, isApiError } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import { saveJson } from "@/lib/download";
import { formatCount } from "@/lib/format";
import { LINK_SETTLE_HOURS } from "@/lib/privacy";
import { ActionSection, ActionSectionSkeleton, Whose, actionRow, actionWords } from "./ActionSection";

const HEADING_ID = "download-data-heading";

/** The count is read out to assistive tech no more often than this, however fast the pages arrive. */
const COUNT_EVERY_MS = 5000;

/** What the file holds (zox: src/account/export.ts). Without a linked number there is far less to put in it. */
function WhatItHolds({ linked }: { linked: boolean }) {
  if (!linked) return "One JSON file with your SAMKIEL ID details and any help requests you've sent.";
  return (
    <>
      One JSON file with your account details, credits, chats, usage, purchases, media download records, invites and
      help requests.
    </>
  );
}

type Failure = "offline" | "too-new" | "unknown";

const FAILURE_COPY: Record<Failure, string> = {
  offline: "Couldn't reach Zox. Check your connection and try again.",
  // 423: the number was linked less than LINK_SETTLE_HOURS ago (lib/privacy.ts).
  "too-new": `Downloading opens ${LINK_SETTLE_HOURS} hours after a number is linked, so nobody else can take a copy of your chats. Come back then.`,
  unknown: "Couldn't gather your data. Try again.",
};

/** What to say about a download that failed, going by its status alone. Null for a 401: sign-in is already on its way. */
function failureFor(status: number | null): Failure | null {
  if (status === 401) return null;
  if (status === NETWORK_ERROR) return "offline";
  return status === 423 ? "too-new" : "unknown";
}

/** The row's words: what the button does, and for whom. */
function CopyOffer({ number }: { number: string | null }) {
  return (
    <>
      Save a copy of what Zox holds for <Whose number={number} />.
    </>
  );
}

/** How far the chat history has got, as the line under the button words it. */
const countLine = (received: number, total: number): string => `${formatCount(received)} of ${formatCount(total)} messages`;

/** A file that was saved: its name, and the long lists that did not arrive whole (as a rule, none). */
interface SavedFile {
  filename: string;
  cutShort: readonly ExportListName[];
}

/**
 * What to say of a file that came up short: which of its long lists is not
 * all there. It names no cause, because the page cannot know one: the
 * account may have changed while the file was being gathered (the number
 * unlinked, its data deleted), or a list may be longer than one download
 * reads.
 */
function missingFrom(cutShort: readonly ExportListName[]): string {
  const messages = cutShort.includes("messages");
  const usage = cutShort.includes("usage");
  if (messages && usage) return "not all of your messages and usage history are in it";
  return messages ? "not all of your messages are in it" : "not all of your usage history is in it";
}

/**
 * The file's name carries the day the export was made. The day is cut from
 * the export's own timestamp as text ("2026-12-22T09:25:00.000Z"), so no
 * date is parsed and no time zone can move it. A timestamp that cannot be
 * read gives the name without a day.
 */
function exportFilename(exportedAt: string): string {
  const day = typeof exportedAt === "string" ? exportedAt.slice(0, 10) : "";
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? `zox-data-${day}.json` : "zox-data.json";
}

interface DownloadDataProps {
  /** The linked WhatsApp number as the account holds it, or null when none is linked. */
  number: string | null;
  /** Hears when a download starts and when it ends, so the page can hold a delete back meanwhile. */
  onRunningChange: (running: boolean) => void;
}

/**
 * Saves what Zox holds for the person as one file on their device. It works
 * with or without a linked number; without one the file holds the SAMKIEL
 * ID details and any help requests.
 * States: ready; gathering (the button is busy and keeps focus, and a line
 * counts the chat messages in as they arrive; assistive tech hears the
 * count every few seconds, not at every page); saved (a line names the
 * file, and says so when a list in it came up short); failed (a line under
 * the row, with its own words when the connection is down or the number
 * was linked too recently, and the button ready for another try).
 * Leaving the page calls a download off, so one is only ever running while
 * this section shows it.
 */
export function DownloadData({ number, onRunningChange }: DownloadDataProps) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ received: number; total: number } | null>(null);
  const [saved, setSaved] = useState<SavedFile | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  // The count as assistive tech last heard it, and when. Zero before a
  // download's first page, so that one is read out at once.
  const [spokenCount, setSpokenCount] = useState("");
  const lastSpoken = useRef(0);

  // False once the person has left the page. A download that carried on
  // unseen would save a file onto some other page, and a delete could no
  // longer know that the copy was still being gathered.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function download() {
    if (busy) return;
    setBusy(true);
    onRunningChange(true);
    setProgress(null);
    setSaved(null);
    setFailure(null);
    setSpokenCount("");
    lastSpoken.current = 0;
    try {
      const data = await getDataExport((received, total) => {
        // Throwing here is what stops the gathering: no more pages are asked for.
        if (!mounted.current) throw new Error("Left the page");
        setProgress({ received, total });
        // A page arrives every moment or so. Read out that often, the
        // counts would queue up and still be playing after the file was
        // saved, so assistive tech gets one only every few seconds.
        if (total > 0 && Date.now() - lastSpoken.current >= COUNT_EVERY_MS) {
          lastSpoken.current = Date.now();
          setSpokenCount(countLine(received, total));
        }
      });
      if (!mounted.current) return;
      const filename = exportFilename(data.exportedAt);
      // A file that came up short is still the person's copy of what could
      // be read, so it is saved all the same, and the line says what it lacks.
      saveJson(data, filename);
      setSaved({ filename, cutShort: data.cutShort ?? [] });
    } catch (error) {
      // 401 is on its way to sign-in; anything else, a lost connection
      // included, gets a line and another try.
      setFailure(failureFor(isApiError(error) ? error.status : null));
    } finally {
      setBusy(false);
      onRunningChange(false);
    }
  }

  // An account with no chats has nothing to count, so it gets no line.
  const counted = busy && progress && progress.total > 0 ? countLine(progress.received, progress.total) : null;

  // A file that came up short is not good news, so its line does not take the positive colour.
  const short = saved !== null && saved.cutShort.length > 0;

  return (
    <ActionSection id={HEADING_ID} title="Download your data" note={<WhatItHolds linked={number !== null} />}>
      <div className={actionRow}>
        <p className={actionWords}>
          <CopyOffer number={number} />
        </p>
        <Button variant="secondary" busy={busy} onClick={() => void download()} className="w-full shrink-0 sm:w-auto">
          {busy ? "Gathering your data" : "Download my data"}
        </Button>
      </div>
      {/* Sighted readers get the count at every page. It is hidden from assistive tech, which gets the paced copy below. */}
      {counted ? (
        <p aria-hidden="true" className="mt-3 text-sm tabular-nums text-ink-2">
          {counted}
        </p>
      ) : null}
      {/* One live line, always in the page, so what arrives in it is read out: the paced count, unseen, then the file's name. */}
      <p role="status" className={saved ? cn("mt-3 text-sm", short ? "text-ink" : "text-positive") : "sr-only"}>
        {saved ? (
          <>
            Saved as <span className="break-all">{saved.filename}</span>
            {short ? `, but ${missingFrom(saved.cutShort)}` : null}. Check your downloads.
          </>
        ) : busy ? (
          spokenCount
        ) : null}
      </p>
      {failure ? (
        <p role="alert" className="mt-3 text-sm text-danger">
          {FAILURE_COPY[failure]}
        </p>
      ) : null}
    </ActionSection>
  );
}

/** Loading placeholder, laid out like the section for a linked number. */
export function DownloadDataSkeleton() {
  return <ActionSectionSkeleton note={<WhatItHolds linked />} words={<CopyOffer number="" />} buttonWidth="sm:w-40" />;
}
