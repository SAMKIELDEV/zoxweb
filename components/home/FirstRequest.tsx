"use client";

import { useRef, useState } from "react";
import { WhatsAppIcon } from "@/components/marketing/BrandIcons";
import { ButtonLink } from "@/components/ui/Button";
import { Swap } from "@/components/ui/Swap";
import { KindDot } from "@/components/usage/kinds";
import { useHandOffFocus } from "@/hooks/useHandOffFocus";
import type { Activity } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { CREDIT_COSTS } from "@/lib/costs";
import { creditCount } from "@/lib/format";
import { WHATSAPP_URL, whatsAppLinkWithText } from "@/lib/site";
import { usageKind, type UsageKind } from "@/lib/usageCharts";

/** The first thing to send. It opens in WhatsApp already typed. */
const FIRST = "Explain what a mutex is, like I'm 12";

/** Two more, each a different side of Zox. `cost` is the name of its price in lib/costs.ts. */
const NEXT: { text: string; kind: UsageKind; cost: string }[] = [
  { text: "Any free courses on data structures?", kind: "search", cost: "Web search" },
  { text: "Make a poster for our study group, Thursday 6pm", kind: "media", cost: "Image generation" },
];

const costOf = (label: string): string | undefined => CREDIT_COSTS.find((item) => item.label === label)?.cost;

/**
 * Home for someone who has not used Zox yet. There is nothing to chart, so
 * the page hands over a message to send and waits for it: the marks above
 * drop, and these words change, when Zox has answered.
 * - no request yet: the message, and "Waiting for your message" once
 *   WhatsApp was opened from here
 * - one request: what it cost, and what to try next. The suggested message
 *   stays in view only if it is likely the one that was sent.
 * From the second request on, Home shows the chart and the list instead.
 */
export function FirstRequest({ first }: { first: Activity | undefined }) {
  const [opened, setOpened] = useState(false);
  const link = first ? WHATSAPP_URL : whatsAppLinkWithText(FIRST);
  const sentIt = first !== undefined && opened && usageKind(first.action_type) === "chat";
  const message = !first || sentIt;

  // From the second request on, the usual Home takes this panel's place.
  const panel = useRef<HTMLDivElement>(null);
  useHandOffFocus(panel);

  return (
    <div ref={panel} className="contents">
      <section
        aria-labelledby="first-request-heading"
        className={cn(
          "grid gap-6 rounded-lg border border-line bg-surface p-5 md:p-7",
          message && "md:grid-cols-[minmax(18rem,1fr)_minmax(0,18.75rem)] md:items-center md:gap-x-8 xl:grid-cols-[minmax(0,1fr)_23.75rem] xl:gap-x-12",
        )}
      >
        <div className="order-last md:order-first">
          <div aria-live="polite">
            <Swap on={first ? "answered" : "waiting"} move="rise">
              <h2 id="first-request-heading" className="text-lg font-semibold text-balance text-ink">
                {first ? "That was your first request" : "Send this, and watch this page"}
              </h2>
              <p className="mt-1.5 max-w-[52ch] text-sm text-ink-2">
                {first
                  ? `It cost ${creditCount(first.credits_charged)}. What you spend shows up here like this.`
                  : link
                    ? "It opens WhatsApp with the words typed. You press send."
                    : "Open your chat with Zox on WhatsApp and send it these words."}
              </p>
            </Swap>
          </div>
          {link ? (
            <div className="mt-4.5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-3">
              <ButtonLink href={link} external variant="primary" onClick={first ? undefined : () => setOpened(true)}>
                <WhatsAppIcon size={18} />
                Open WhatsApp
              </ButtonLink>
              <p role="status" className="text-sm text-ink-2">
                {opened && !first ? (
                  <span className="mt-3 flex animate-settle items-center gap-2.5 sm:mt-0">
                    <span aria-hidden="true" className="size-2 rounded-full bg-accent motion-safe:animate-breathe" />
                    Waiting for your message
                  </span>
                ) : null}
              </p>
            </div>
          ) : null}
        </div>
        {/* The message as it will look in the chat. */}
        {message ? (
          <div className="flex items-center rounded-lg bg-wa-bg px-3.5 py-4 md:min-h-32">
            <p className="ml-auto max-w-[88%] rounded-md rounded-tr-xs bg-wa-out px-2.5 py-1.5 text-base text-wa-ink shadow-wa">{FIRST}</p>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="then-try-heading">
        <h2 id="then-try-heading" className="mb-3.5 text-lg font-semibold text-ink">
          Then try
        </h2>
        {/* role="list": Safari drops list semantics from a list with no markers. */}
        <ul role="list" className="border-t border-line">
          {NEXT.map(({ text, kind, cost }) => {
            const send = whatsAppLinkWithText(text);
            return (
              <li key={text} className="flex items-center gap-3 border-b border-line py-2.5">
                <KindDot kind={kind} />
                <p className="min-w-0 flex-1 text-base text-ink sm:flex sm:items-baseline sm:justify-between sm:gap-4">
                  <span className="block">{text}</span>
                  <span className="block shrink-0 text-sm tabular-nums text-ink-2">{costOf(cost)}</span>
                </p>
                {send ? (
                  <ButtonLink href={send} external className="shrink-0">
                    Send<span className="sr-only">: {text}</span>
                  </ButtonLink>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
