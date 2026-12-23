"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { rise } from "@/lib/motion";

/** How long after the title the rest of the page starts. */
const AFTER_TITLE_MS = 50;

/**
 * Moving from one dashboard page to another: the title rises in, then
 * everything under it.
 *
 * This sits in the shell, which stays mounted, so it can tell a move from a
 * first load: the page the dashboard is opened on is simply there. (A
 * template file cannot do this. It does not remount between two pages of the
 * same section, and it does on a first load.) Only what is on the page when
 * it arrives moves. A block that is still loading then has its own way in.
 */
export function PageEnter({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const page = useRef<HTMLDivElement>(null);
  const shown = useRef(pathname);

  useLayoutEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    Array.from(page.current?.children ?? []).forEach((block, index) => rise(block, index === 0 ? 0 : AFTER_TITLE_MS));
  }, [pathname]);

  return <div ref={page}>{children}</div>;
}
