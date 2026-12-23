"use client";

import { useEffect, useRef, useState } from "react";

/** The phone bar's height (h-14 in MobileBar.tsx): a title under it is out of sight. */
const BAR = 56;

/**
 * Phones: once the page's title has scrolled up behind the bar, its name
 * shows in the bar, so the page on screen always has one. It sits right
 * under the title it stands in for, and repeats it, so it is hidden from
 * assistive tech.
 */
export function BarTitle({ title }: { title: string }) {
  const foot = useRef<HTMLSpanElement>(null);
  const [away, setAway] = useState(false);

  useEffect(() => {
    if (!foot.current) return;
    // Only what scrolled off the top counts, not a title below the screen.
    const observer = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting && entry.boundingClientRect.top < BAR), {
      rootMargin: `-${BAR}px 0px 0px`,
    });
    observer.observe(foot.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <span ref={foot} aria-hidden="true" className="block h-px" />
      {away ? (
        <span
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-16 top-0 z-20 flex h-14 animate-settle items-center justify-center text-base font-medium text-ink md:hidden"
        >
          <span className="truncate">{title}</span>
        </span>
      ) : null}
    </>
  );
}
