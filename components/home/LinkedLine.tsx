"use client";

import { useEffect, useRef } from "react";
import { formatPhone } from "@/lib/format";

/** One end of the line. */
function End({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <p className={className}>
      <span className="block text-sm text-ink-2">{label}</span>
      <span className="text-base tabular-nums whitespace-nowrap text-ink">{value}</span>
    </p>
  );
}

const dot = "absolute left-0 size-3.5 rounded-full bg-accent sm:top-1/2 sm:-translate-y-1/2";

/**
 * The WhatsApp number and the SAMKIEL ID, joined by a line that draws itself
 * once. It shows on the visit that linked them, in place of the usual
 * "Connected to". The line lies across from 640px and runs down on phones.
 */
export function LinkedLine({ number, samkielId }: { number: string; samkielId: string }) {
  // The code's panel had focus and has just left the page. Without this, focus is nowhere and nobody hears that it worked.
  const said = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (document.activeElement === document.body) said.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="grid gap-1.5 rounded-lg border border-line bg-surface px-6 py-4 sm:grid-cols-[auto_minmax(5.5rem,1fr)_auto] sm:items-center sm:gap-4.5">
      <p ref={said} role="status" tabIndex={-1} className="sr-only">
        WhatsApp is linked. Here&apos;s your balance.
      </p>
      <End label="WhatsApp" value={formatPhone(number)} />
      <div aria-hidden="true" className="relative h-18 text-sm text-ink-2 sm:h-12">
        <span
          className={
            "absolute top-0 left-1.5 h-full w-0.5 origin-top-left bg-accent [--from:1_0] motion-safe:animate-[zox-join_var(--dur-slow)_var(--ease-zox)] " +
            "sm:top-1/2 sm:left-0 sm:h-0.5 sm:w-full sm:-translate-y-1/2 sm:[--from:0_1]"
          }
        />
        <span className={`${dot} top-0`} />
        <span className={`${dot} bottom-0 sm:right-0 sm:bottom-auto sm:left-auto`} />
        <span className="absolute top-1/2 left-7 -translate-y-1/2 animate-[zox-settle_var(--dur-base)_var(--ease-zox)_300ms_backwards] sm:inset-x-0 sm:top-0 sm:translate-y-0 sm:text-center">
          Linked
        </span>
      </div>
      <End label="SAMKIEL ID" value={samkielId} className="sm:text-right" />
    </div>
  );
}
