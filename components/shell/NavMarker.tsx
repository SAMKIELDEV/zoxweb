"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { slide } from "@/lib/motion";

/** The marker's short terracotta edge, so the current page is never marked by a fill alone. In high contrast mode, where fills are not drawn, it takes that mode's own highlight. */
export const markerEdge =
  "before:absolute before:top-1/2 before:left-0 before:h-5 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-accent forced-colors:before:bg-[Highlight]";

/**
 * The sidebar's mark on the current page. There is one of it: when another
 * row becomes current it slides there from the row it left, so the eye can
 * follow. It is drawn inside the row, behind its words, which puts it in
 * the right place from the first paint.
 *
 * `last` belongs to the nav around the rows. The marker writes down which
 * row it leaves, and the next one starts from there.
 */
export function NavMarker({ last }: { last: RefObject<number | null> }) {
  const marker = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const row = marker.current?.parentElement;
    if (!marker.current || !row) return;
    if (last.current !== null) slide(marker.current, last.current - row.offsetTop);
    // A layout cleanup, because the row is still in its place then.
    return () => {
      last.current = row.offsetTop;
    };
  }, [last]);

  return <span ref={marker} aria-hidden="true" className={`absolute inset-0 -z-1 rounded-md bg-line ${markerEdge}`} />;
}
