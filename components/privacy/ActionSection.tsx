/**
 * The pieces the two sections of Privacy & data share, so Download and
 * Delete cannot drift apart: the section frame, the action row, the words
 * for whose data it is, and the loading placeholder.
 */

import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import type { Snapshot } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatPhone } from "@/lib/format";

/** The WhatsApp number a snapshot is linked to, as the account holds it, or null when none is linked. */
export function linkedNumber(snapshot: Snapshot): string | null {
  return snapshot.linked ? snapshot.account.whatsapp_number : null;
}

/**
 * An action row, laid out as Settings lays out its own (UnlinkWhatsApp,
 * SignOutRow): words on the left, one button on the right, stacked on phones.
 */
export const actionRow = "flex flex-col gap-4 border-y border-line py-4 sm:flex-row sm:items-baseline sm:justify-between";

/** The words in an action row. They wrap, so they never push the button off the row. */
export const actionWords = "min-w-0 wrap-break-word text-base text-ink-2";

/** The note under a section's heading: its size, width and the space below it. */
const noteBox = "mb-6 max-w-[60ch] text-base";

/**
 * Whose data an action is about, as it reads inside a sentence: the linked
 * WhatsApp number, or "this SAMKIEL ID" when no number is linked. A number
 * that cannot be shown reads "this number".
 */
export function Whose({ number }: { number: string | null }) {
  if (number === null) return "this SAMKIEL ID";
  const phone = formatPhone(number);
  return phone ? <span className="tabular-nums text-ink">{phone}</span> : "this number";
}

interface ActionSectionProps {
  /** The heading's id, which also names the section. */
  id: string;
  title: string;
  /** What the action covers, in a sentence or two. */
  note?: ReactNode;
  /** The action row and any lines under it. */
  children: ReactNode;
}

/** One of the page's two sections: the heading, what the action covers, then the action itself. */
export function ActionSection({ id, title, note, children }: ActionSectionProps) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-4 text-lg font-semibold text-ink">
        {title}
      </h2>
      {note ? <p className={cn(noteBox, "wrap-break-word text-ink-2")}>{note}</p> : null}
      {children}
    </section>
  );
}

/**
 * Stands in for running text of any length. The words are rendered unseen
 * to hold their space and a bar is drawn over each line they take, so the
 * placeholder is as tall as the real text at every width. `lines` is the
 * most lines it draws bars for; any beyond the text are cut off with it.
 */
function TextSkeleton({ children, lines, className }: { children: ReactNode; lines: number; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      <div className="invisible">{children}</div>
      <div className="absolute inset-0">
        {Array.from({ length: lines }, (_, index) => (
          <div key={index} className="flex h-lh items-center">
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

interface ActionSectionSkeletonProps {
  /** The section's note, to hold its space. */
  note: ReactNode;
  /** The action row's words, to hold theirs. */
  words: ReactNode;
  /** The button's width from 640px, as a class. Below that it fills the row. */
  buttonWidth: string;
}

/**
 * Loading placeholder for a section: the heading, the note, and the action
 * row with its one button. It is laid out like the real section for a
 * linked number, so it is the same height at every width.
 */
export function ActionSectionSkeleton({ note, words, buttonWidth }: ActionSectionSkeletonProps) {
  return (
    <div aria-hidden="true">
      <Skeleton className="mb-4 h-lh w-48 max-w-full text-lg" />
      <TextSkeleton lines={24} className={noteBox}>
        {note}
      </TextSkeleton>
      <div className="flex flex-col gap-4 border-y border-line py-4 sm:flex-row sm:items-center sm:justify-between">
        <TextSkeleton lines={6} className="min-w-0 text-base">
          {words}
        </TextSkeleton>
        <Skeleton className={cn("h-11 w-full shrink-0 rounded-md", buttonWidth)} />
      </div>
    </div>
  );
}
