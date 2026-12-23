"use client";

import { CaretDown } from "@phosphor-icons/react/dist/ssr";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { HELP_FAQS } from "./faqs";

/**
 * Common questions: a list of disclosures separated by hairlines. Each
 * question is a button that shows or hides its own answer and no other, so
 * several can be open at once and opening one never moves the rest. All
 * start closed. An answer is a region named by its question, and while
 * closed it is out of the page altogether (`hidden`). Nothing animates: the
 * answer appears and the caret turns at once.
 *
 * `canSend` is false when the request form is not on the page (a closed
 * account). The sentences that point at the form are then left out.
 */
export function HelpFaqs({ canSend }: { canSend: boolean }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set<string>());

  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <section aria-labelledby="help-questions-heading">
      <h2 id="help-questions-heading" className="mb-4 text-lg font-semibold text-ink">
        Common questions
      </h2>
      <div className="divide-y divide-line border-y border-line">
        {HELP_FAQS.map((faq) => {
          const expanded = open.has(faq.id);
          const buttonId = `help-question-${faq.id}`;
          const panelId = `help-answer-${faq.id}`;
          return (
            <div key={faq.id}>
              {/* A question is a row, not a title: sans, at body size. */}
              <h3 className="font-sans text-base font-medium tracking-normal text-ink">
                <button
                  type="button"
                  id={buttonId}
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => toggle(faq.id)}
                  className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 px-3 py-3 text-left transition-colors duration-(--dur-fast) ease-zox hover:bg-wash"
                >
                  <span className="min-w-0 wrap-break-word">{faq.question}</span>
                  <CaretDown aria-hidden="true" size={20} className={cn("shrink-0 text-ink-2", expanded && "rotate-180")} />
                </button>
              </h3>
              <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!expanded} className="px-3 pt-1 pb-5">
                <p className="max-w-[60ch] text-base text-ink-2">
                  {faq.answer}
                  {canSend && faq.ask ? (
                    <>
                      {" "}
                      {faq.ask}
                    </>
                  ) : null}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
