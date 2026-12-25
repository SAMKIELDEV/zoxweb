import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const line = "underline underline-offset-4 transition-colors duration-(--dur-fast) ease-zox";
export const textLinkClass = `text-accent-ink hover:text-ink ${line}`;
/** For a link on `surface`, where the accent is too faint for small text (4.3:1). */
export const inkLinkClass = `text-ink decoration-track hover:decoration-ink ${line}`;

interface TextLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
  /** Opens in a new tab and skips the client router. */
  external?: boolean;
  /** Loads the whole page ahead, so it opens at once. For the few places people go next. */
  prefetch?: boolean;
  /** "ink" on a raised surface. */
  tone?: "accent" | "ink";
}

/** An inline link. The underline is the signal, so color is never the only one. */
export function TextLink({ href, children, className, external, prefetch, tone = "accent" }: TextLinkProps) {
  const classes = cn(tone === "ink" ? inkLinkClass : textLinkClass, className);
  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={classes}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} prefetch={prefetch} className={classes}>
      {children}
    </Link>
  );
}
