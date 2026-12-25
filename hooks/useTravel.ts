"use client";

import { useEffect, useState } from "react";

/** The things on screen now that can travel to the next page. */
const onScreen = new Set<string>();

/**
 * For a thing that is on two pages and moves from one to the other when the
 * second takes the first one's place (a <ViewTransition> with this name and
 * the share class "page-travel" on both). True on the page it travelled to,
 * which then must not draw it from nothing again. Undefined: it stays put.
 */
export function useTravel(name: string | undefined): boolean {
  // Read while this page is first drawn: the page it replaces is still there then.
  const [arrived] = useState(() => name !== undefined && onScreen.has(name));

  useEffect(() => {
    if (name === undefined) return;
    onScreen.add(name);
    return () => {
      onScreen.delete(name);
    };
  }, [name]);

  return arrived;
}
