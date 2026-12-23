"use client";

import { useRef, useState, type ReactNode, type RefObject } from "react";
import { useHandOffFocus } from "@/hooks/useHandOffFocus";
import { cn } from "@/lib/cn";
import { Button } from "./Button";

interface EmptyStateProps {
  /** One short line in Zox's voice. */
  message: string;
  /** One clear next step, if there is one. */
  action?: ReactNode;
  className?: string;
}

/** Nothing to show yet. No illustration: a line and, at most, one action. */
export function EmptyState({ message, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-start gap-4 py-6", className)}>
      <p className="max-w-[52ch] text-base text-ink-2">{message}</p>
      {action}
    </div>
  );
}

interface ErrorStateProps {
  /** What failed, in plain words. Never a raw error or status code. */
  message: string;
  onRetry?: () => void;
  /** Another go is under way. The button says so when it was the one pressed: a page also tries again by itself, every few seconds on Home. */
  retrying?: boolean;
  className?: string;
  /**
   * Where focus goes when this block is replaced while focus is inside it.
   * Left out, that is the page's main region, which suits a block standing
   * in for a page or one of its sections. A block inside a form names the
   * part of the form that takes its place, so focus stays in the form. That
   * part has to be able to take focus: give it tabIndex -1 if it is not a
   * control. Pass the same ref for as long as the block is shown.
   */
  focusAfter?: RefObject<HTMLElement | null>;
}

/**
 * Something failed to load. Says what, and offers another go.
 *
 * Only the message is the alert. The retry button sits outside it, so a
 * change of its label ("Try again", "Trying again") is not read out as a
 * fresh alert each time.
 */
export function ErrorState({ message, onRetry, retrying = false, className, focusAfter }: ErrorStateProps) {
  const block = useRef<HTMLDivElement>(null);

  // `pressed` holds until the go it started is over.
  const [last, setLast] = useState({ retrying, pressed: false });
  if (last.retrying !== retrying) setLast({ retrying, pressed: last.pressed && retrying });

  // When a retry works, the page replaces this block and the button that had focus is gone.
  useHandOffFocus(block, focusAfter);

  return (
    <div ref={block} className={cn("flex flex-col items-start gap-4 py-6", className)}>
      <p role="alert" className="max-w-[52ch] text-base text-ink">
        {message}
      </p>
      {onRetry ? (
        <Button
          variant="secondary"
          onClick={() => {
            setLast({ retrying, pressed: true });
            onRetry();
          }}
          busy={retrying && last.pressed}
          busyLabel="Trying again"
        >
          Try again
        </Button>
      ) : null}
    </div>
  );
}
