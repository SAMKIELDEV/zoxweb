import Link from "next/link";
import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "soft" | "quiet" | "danger";
export type ButtonSize = "lg" | "md" | "sm";

const base =
  "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap " +
  "transition-[background-color,border-color,color,transform] duration-(--dur-fast) ease-zox " +
  "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 " +
  "aria-disabled:pointer-events-none aria-disabled:not-aria-busy:opacity-50";

/** One primary per view. Everything else is secondary or quiet. */
const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent-strong text-on-accent hover:bg-accent-deep",
  secondary: "border border-line text-ink hover:bg-wash",
  soft: "bg-surface text-ink hover:bg-wash",
  quiet: "text-ink-2 hover:bg-wash hover:text-ink",
  danger: "border border-line text-danger hover:bg-wash",
};

/**
 * md is 44px tall, the minimum tap target. sm is for dense desktop rows.
 * lg (52px) is the landing page's main call to action.
 * Each size sets its own text size, so no two size classes ever meet.
 */
const sizes: Record<ButtonSize, string> = {
  lg: "h-13 px-6 text-copy",
  md: "h-11 px-5 text-sm",
  sm: "h-9 px-4 text-sm",
};

/** "pill" is fully rounded, for the public pages' floating header and composer. */
export type ButtonShape = "default" | "pill";

export function buttonClass(
  variant: ButtonVariant = "secondary",
  size: ButtonSize = "md",
  className?: string,
  shape: ButtonShape = "default",
): string {
  return cn(base, shape === "pill" ? "rounded-full" : "rounded-md", variants[variant], sizes[size], className);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /**
   * Work this button started is still running. It ignores presses but keeps
   * its color, its width and keyboard focus, and a thin line runs along its
   * foot. Use this, not `disabled`, for "in progress": a natively disabled
   * button drops focus, and the person has to find it again when the work
   * ends or fails. Keep `disabled` for "this cannot be done right now".
   */
  busy?: boolean;
  /** What the button says while it is busy: "Sending" for "Send". */
  busyLabel?: string;
  ref?: Ref<HTMLButtonElement>;
}

/** Stops a press, including the form submit it would otherwise trigger. */
const swallow = (event: MouseEvent<HTMLButtonElement>) => event.preventDefault();

/** The label on show fades in when it takes over; the other one only holds its room. */
const labelShown = "transition-opacity duration-(--dur-fast) ease-zox";
const labelHidden = "invisible opacity-0";

export function Button({ variant, size, className, type = "button", busy = false, busyLabel, onClick, children, ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      onClick={busy ? swallow : onClick}
      className={buttonClass(variant, size, cn(busy && workingEdge, className))}
      {...rest}
    >
      {busyLabel ? (
        // Both labels lie on the same spot, so the button is always as wide as the longer one and never jumps. Only the visible one is read out.
        <span className="grid *:[grid-area:1/1]">
          <span className={busy ? labelHidden : labelShown}>{children}</span>
          <span className={busy ? labelShown : labelHidden}>{busyLabel}</span>
        </span>
      ) : (
        children
      )}
      {busy ? <WorkingLine /> : null}
    </button>
  );
}

/** What the element around a WorkingLine needs, so the line lies on its foot and follows its corners. */
export const workingEdge = "relative overflow-clip";

/**
 * The line along the foot of a button at work, in the color of its words.
 * It waits a moment, so quick work shows nothing, then slows as it goes and
 * stops short of the end.
 */
export function WorkingLine() {
  return <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.75 origin-left animate-working bg-current opacity-75" />;
}

interface ButtonLinkProps {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
  /** Opens in a new tab and skips the client router. */
  external?: boolean;
  shape?: ButtonShape;
  /** Loads the whole page ahead, so it opens at once. For the few places people go next. */
  prefetch?: boolean;
  /** For a page that has something to say once the link was used. The link still does its own work. */
  onClick?: () => void;
  /**
   * For a link that a script gives a new address before React starts (the
   * invite page's chat links, lib/invite.ts): a data attribute for the
   * script to find it by, and permission for the address to differ from
   * the server's. Both go onto the link as they are.
   */
  suppressHydrationWarning?: boolean;
  [dataAttribute: `data-${string}`]: string | undefined;
}

/** A link that looks like a button, for actions that navigate. */
export function ButtonLink({ href, variant, size, className, children, external, shape, prefetch, ...mark }: ButtonLinkProps) {
  const classes = buttonClass(variant, size, className, shape);
  if (external) {
    return (
      <a href={href} className={classes} target="_blank" rel="noreferrer" {...mark}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} prefetch={prefetch} className={classes} {...mark}>
      {children}
    </Link>
  );
}
