"use client";

import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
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
  retryLabel?: string;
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
export function ErrorState({ message, onRetry, retryLabel = "Try again", className, focusAfter }: ErrorStateProps) {
  const block = useRef<HTMLDivElement>(null);

  // When a retry works, the page replaces this block and the button that
  // had focus is gone. Hand focus to the page's main region so a keyboard
  // user is not dropped back at the top of the document, or to the place
  // the caller names in `focusAfter`. This runs as a layout cleanup because
  // that is the last moment the button is still in the page and still
  // focused. `focusAfter` is read a moment later, once the page has changed:
  // if what it names left the page along with this block, it is empty by
  // then, and the main region takes focus as it would have.
  useLayoutEffect(() => {
    const node = block.current;
    return () => {
      if (!node || !node.contains(document.activeElement)) return;
      const main = node.closest("main");
      queueMicrotask(() => (focusAfter?.current ?? main)?.focus({ preventScroll: true }));
    };
    // Set up once. `focusAfter` is a ref: the same object on every render.
  }, []);

  return (
    <div ref={block} className={cn("flex flex-col items-start gap-4 py-6", className)}>
      <p role="alert" className="max-w-[52ch] text-base text-ink">
        {message}
      </p>
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
