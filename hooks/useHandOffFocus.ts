"use client";

import { useLayoutEffect, type RefObject } from "react";

/**
 * When this block leaves the page while focus is inside it, the control
 * that had focus is gone. This hands focus to the page's main region, so a
 * keyboard user is not dropped back at the top of the document, or to the
 * place `to` names.
 *
 * It runs as a layout cleanup because that is the last moment the control
 * is still in the page and still focused. `to` is read a moment later,
 * once the page has changed: if what it names left along with this block,
 * it is empty by then, and the main region takes focus as it would have.
 */
export function useHandOffFocus(block: RefObject<HTMLElement | null>, to?: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const node = block.current;
    return () => {
      if (!node || !node.contains(document.activeElement)) return;
      const main = node.closest("main");
      queueMicrotask(() => (to?.current ?? main)?.focus({ preventScroll: true }));
    };
    // Set up once. Both are refs: the same objects on every render.
  }, []);
}
