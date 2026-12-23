"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";

/**
 * Picking one point of a chart: by pointing at it, by touching or dragging
 * anywhere on the plot (the nearest point is picked, so nobody has to hit a
 * thin column), or with the arrow keys. Spread `scrub` on the plot, which
 * has to span its `count` points evenly from edge to edge, and give it an
 * aria-label and an aria-valuetext that says the picked point in words.
 *
 * It is a slider to assistive technology: one tab stop, moved with the arrow
 * keys, and each stop is read out. `index` is null while nothing is picked.
 */
export function useScrub(count: number) {
  const [picked, setPicked] = useState<number | null>(null);
  // A shorter period can arrive under a pick that is past its end.
  const index = picked !== null && picked < count ? picked : null;
  const last = count - 1;

  const pick = (event: PointerEvent<HTMLElement>) => {
    const plot = event.currentTarget.getBoundingClientRect();
    if (plot.width > 0) setPicked(Math.max(0, Math.min(last, Math.floor(((event.clientX - plot.left) / plot.width) * count))));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    // Alt and Left is the browser's Back, Ctrl and Home the top of the page. Those are not ours to take.
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const from = index ?? last;
    const to: Record<string, number | null> = {
      ArrowLeft: Math.max(0, from - 1),
      ArrowDown: Math.max(0, from - 1),
      ArrowRight: Math.min(last, from + 1),
      ArrowUp: Math.min(last, from + 1),
      Home: 0,
      End: last,
      Escape: null,
    };
    if (!(event.key in to)) return;
    event.preventDefault();
    setPicked(to[event.key]);
  };

  return {
    index,
    scrub: {
      role: "slider",
      tabIndex: 0,
      "aria-valuemin": 1,
      "aria-valuemax": count,
      "aria-valuenow": (index ?? last) + 1,
      onPointerDown: pick,
      onPointerMove: pick,
      // A finger that lifts leaves its pick on screen to be read. A mouse that moves away does not.
      onPointerLeave: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === "mouse") setPicked(null);
      },
      // The browser took the finger over to scroll the page: it only passed by, and picked nothing.
      onPointerCancel: () => setPicked(null),
      // A press has already picked its point by the time focus arrives.
      onFocus: () => setPicked((current) => current ?? last),
      onBlur: () => setPicked(null),
      onKeyDown,
    } as const,
  };
}
