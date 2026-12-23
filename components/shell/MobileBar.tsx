"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/ui/Logo";
import { useNavCredits } from "@/hooks/useNavCredits";
import { BILLING_ITEM, FOOT_ITEMS, NAV_ITEMS, isActive } from "./nav";
import { NavRow } from "./NavRow";
import { SignOutButton } from "./SignOutButton";
import { ThemeToggle } from "./ThemeToggle";

const SHEET_ID = "dashboard-menu";

/** The menu button's three lines. In the open sheet they turn into an X (.menu-line in app/globals.css). */
function MenuLines() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path className="menu-line" d="M3 5h16" />
      <path className="menu-line" d="M3 11h16" />
      <path className="menu-line" d="M3 17h16" />
    </svg>
  );
}

/**
 * Phones only: a slim bar with the Z mark, a menu button and, once the
 * page's title has scrolled away, its name (BarTitle.tsx). The menu is a
 * modal sheet (a native dialog, so focus stays inside it, Escape closes it
 * and the page behind is inert) holding the same items as the sidebar. Its
 * first row lies exactly over the bar, so it seems to unroll out of it.
 */
export function MobileBar() {
  const pathname = usePathname();
  const sheet = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const credits = useNavCredits();

  // A link in the sheet closes it; so does any other change of page.
  useEffect(() => {
    sheet.current?.close();
  }, [pathname]);

  // From 768px the bar and its sheet are not drawn. A sheet left open, by turning the phone, would still keep the page from answering.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 48rem)");
    const close = () => {
      if (wide.matches) sheet.current?.close();
    };
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  const show = () => {
    sheet.current?.showModal();
    setOpen(true);
  };
  const hide = () => sheet.current?.close();

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-paper px-3 md:hidden">
      <Link href="/dashboard" aria-label="Zox, home" className="inline-flex size-11 items-center justify-center rounded-sm">
        <LogoMark alt="" className="size-6" />
      </Link>
      <button
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={SHEET_ID}
        className="flex size-11 items-center justify-center rounded-md text-ink transition-colors duration-(--dur-fast) ease-zox hover:bg-wash"
      >
        <MenuLines />
        <span className="sr-only">Menu</span>
      </button>

      <dialog
        id={SHEET_ID}
        ref={sheet}
        aria-label="Menu"
        onClose={() => setOpen(false)}
        // A press on the backdrop lands on the dialog itself: close.
        onClick={(event) => {
          if (event.target === event.currentTarget) hide();
        }}
        className="menu-sheet fixed inset-x-0 top-0 bottom-auto m-0 max-h-dvh w-full max-w-none border-b border-line bg-paper p-0 text-ink shadow-lift"
      >
        <div className="flex flex-col px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex h-14 items-center justify-between">
            <span className="inline-flex size-11 items-center justify-center">
              <LogoMark alt="" className="size-6" />
            </span>
            <button
              type="button"
              onClick={hide}
              className="flex size-11 items-center justify-center rounded-md text-ink transition-colors duration-(--dur-fast) ease-zox hover:bg-wash"
            >
              <MenuLines />
              <span className="sr-only">Close menu</span>
            </button>
          </div>

          <nav aria-label="Main" className="flex flex-col gap-1 pt-2">
            <ul role="list" className="flex flex-col gap-1">
              {[...NAV_ITEMS, ...FOOT_ITEMS].map((item) => (
                <li key={item.href}>
                  <NavRow
                    item={item}
                    active={isActive(pathname, item.href)}
                    place="sheet"
                    credits={item === BILLING_ITEM ? credits : undefined}
                    onNavigate={hide}
                  />
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
            <SignOutButton className="text-base" />
            <ThemeToggle />
          </div>
        </div>
      </dialog>
    </header>
  );
}
