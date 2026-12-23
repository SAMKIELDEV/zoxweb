"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { LogoMark } from "@/components/ui/Logo";
import { useNavCredits } from "@/hooks/useNavCredits";
import { BILLING_ITEM, FOOT_ITEMS, NAV_ITEMS, isActive, type NavItem } from "./nav";
import { NavMarker } from "./NavMarker";
import { NavRow } from "./NavRow";
import { SignOutButton } from "./SignOutButton";
import { ThemeToggle } from "./ThemeToggle";

/**
 * Desktop navigation: a floating panel inset from the screen's edges.
 * A 64px icon rail (with tooltips) from 768px, opening to 220px with
 * labels from 1024px. Help, Settings, the theme and Sign out sit at its foot.
 * One marker slides between the rows, in both lists. Hidden on phones, where
 * MobileBar and its menu sheet take over.
 *
 * Every row has to stay in reach in a short window (a laptop zoomed in, a
 * phone on its side). The heights, from the classes below: 32px of inset,
 * 2px of border, the 64px logo block, 20px of nav padding, 188px for the
 * four pages and a 16px gap; then the foot, with 13px of rule and padding,
 * 92px for Help and Settings, a 4px gap, and the theme and Sign out.
 * - Open panel: those two sit side by side (44px), so 475px in all, and up
 *   to 40px more while a failed sign-out is noted under its button. In a
 *   shorter window the nav scrolls inside the fixed panel.
 * - Icon rail: they stack (92px), so 523px in all. The rail cannot scroll
 *   the same way: a box that scrolls clips what reaches outside it, and the
 *   tooltips and the sign-out note sit beside the rail. In a window under
 *   528px tall it stops being fixed and scrolls with the page instead (the
 *   short-rail variant in app/globals.css).
 */
export function SidebarNav() {
  const pathname = usePathname();
  const credits = useNavCredits();
  const lastMarked = useRef<number | null>(null);

  const row = (item: NavItem) => (
    <li key={item.href}>
      <NavRow
        item={item}
        active={isActive(pathname, item.href)}
        place="panel"
        credits={item === BILLING_ITEM ? credits : undefined}
        marker={<NavMarker last={lastMarked} />}
      />
    </li>
  );

  return (
    <aside className="fixed top-4 bottom-4 left-4 z-20 hidden w-16 flex-col rounded-lg border border-line bg-sidebar shadow-soft md:flex lg:w-55 short-rail:absolute short-rail:bottom-auto">
      <div className="flex h-16 shrink-0 items-center justify-center px-3 lg:justify-start lg:px-5">
        <Link href="/dashboard" aria-label="Zox, home" className="inline-flex size-11 items-center justify-center rounded-sm">
          <LogoMark alt="" />
        </Link>
      </div>

      {/* scroll-py-2: a row scrolled into view by the keyboard keeps room for its focus ring. isolate: the marker goes behind the rows' words, not behind the panel. */}
      <nav aria-label="Main" className="relative isolate flex min-h-0 flex-1 flex-col justify-between gap-4 px-2 pt-2 pb-3 lg:scroll-py-2 lg:overflow-y-auto">
        <ul role="list" className="flex flex-col gap-1">
          {NAV_ITEMS.map(row)}
        </ul>

        <div className="flex flex-col gap-1 border-t border-line pt-3">
          <ul role="list" className="flex flex-col gap-1">
            {FOOT_ITEMS.map(row)}
          </ul>
          <div className="flex flex-col-reverse items-center gap-1 lg:flex-row lg:items-start">
            <SignOutButton className="w-full justify-center lg:justify-start" labelClassName="sr-only lg:not-sr-only" />
            <ThemeToggle className="shrink-0" />
          </div>
        </div>
      </nav>
    </aside>
  );
}
